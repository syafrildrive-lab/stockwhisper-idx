// Scan berbasis aturan (tanpa AI). Masukan: baris harian dari /api/historical.
const B=c=>Math.abs(c.close-c.open), R=c=>c.high-c.low||1e-9, naik=c=>c.close>c.open, turun=c=>c.close<c.open;
const atas=c=>c.high-Math.max(c.open,c.close), bawah=c=>Math.min(c.open,c.close)-c.low;
const tengah=c=>(c.open+c.close)/2, kecil=c=>B(c)<=R(c)*.3, besar=c=>B(c)>=R(c)*.6;
const dalam=(a,b)=>Math.max(b.open,b.close)<Math.max(a.open,a.close)&&Math.min(b.open,b.close)>Math.min(a.open,a.close);

export function pola(d,i){
 const c=d[i],p=d[i-1],q=d[i-2],h=[];
 if(!c||!p||!q)return h;
 const t=(nama,arah,n)=>h.push({nama,arah,n});
 const tren=p.close-d[Math.max(0,i-6)].close;
 if(B(c)<=R(c)*.1)t("Doji","netral",1);
 else if(B(c)>=R(c)*.9)t("Marubozu",naik(c)?"bullish":"bearish",1);
 if(B(c)>R(c)*.1&&kecil(c)){
  if(tren<0&&bawah(c)>=2*B(c)&&atas(c)<=B(c))t("Hammer","bullish",1);
  if(tren>0&&atas(c)>=2*B(c)&&bawah(c)<=B(c))t("Shooting Star","bearish",1);
 }
 if(turun(p)&&naik(c)&&c.open<=p.close&&c.close>=p.open&&B(c)>B(p))t("Bullish Engulfing","bullish",2);
 if(naik(p)&&turun(c)&&c.open>=p.close&&c.close<=p.open&&B(c)>B(p))t("Bearish Engulfing","bearish",2);
 if(besar(p)&&dalam(p,c))t(turun(p)?"Bullish Harami":"Bearish Harami",turun(p)?"bullish":"bearish",2);
 if(turun(q)&&besar(q)&&kecil(p)&&naik(c)&&c.close>tengah(q))t("Morning Star","bullish",3);
 if(naik(q)&&besar(q)&&kecil(p)&&turun(c)&&c.close<tengah(q))t("Evening Star","bearish",3);
 const tiga=[q,p,c];
 if(tiga.every(x=>naik(x)&&besar(x))&&p.close>q.close&&c.close>p.close)t("Three White Soldiers","bullish",3);
 if(tiga.every(x=>turun(x)&&besar(x))&&p.close<q.close&&c.close<p.close)t("Three Black Crows","bearish",3);
 return h;
}

function peluang(d,nama){
 return [1,3,5].map(h=>{
  let n=0,up=0;
  for(let i=2;i<d.length-h;i++)if(pola(d,i).some(x=>x.nama===nama)){n++;if(d[i+h].close>d[i].close)up++;}
  return {hari:h,sampel:n,naik:n>=5?Math.round(up/n*100):null};
 });
}

const rata=a=>a.reduce((s,x)=>s+x,0)/a.length;
export function scan(mentah){
 const d=(mentah||[]).filter(x=>x.date&&[x.open,x.high,x.low,x.close].every(v=>v>0)).sort((a,b)=>a.date.localeCompare(b.date));
 if(d.length<25)return {error:"Data historis kurang dari 25 hari."};
 const n=d.length,c=d[n-1],ma=k=>n>=k?Math.round(rata(d.slice(-k).map(x=>x.close))):null;
 const ma20=ma(20),ma50=ma(50);
 const ketemu=[];
 for(let mundur=0;mundur<3;mundur++)for(const x of pola(d,n-1-mundur))
  if(!ketemu.some(y=>y.nama===x.nama))ketemu.push({...x,candle:mundur?mundur+" hari sebelum terakhir":"terakhir",i:n-1-mundur,peluang:peluang(d,x.nama)});
 // swing: puncak/lembah 2 candle kiri-kanan, 120 hari terakhir
 const hi=[],lo=[];
 for(let i=Math.max(2,n-120);i<n-2;i++){const w=d.slice(i-2,i+3);
  if(d[i].high===Math.max(...w.map(x=>x.high)))hi.push(d[i].high);
  if(d[i].low===Math.min(...w.map(x=>x.low)))lo.push(d[i].low);}
 const level=[ma20,ma50].filter(Boolean);
 const res=[...new Set([...hi,...level])].filter(v=>v>c.close).sort((a,b)=>a-b);
 const sup=[...new Set([...lo,...level])].filter(v=>v<c.close).sort((a,b)=>b-a);
 const R1=res[0]??null,S1=sup[0]??null,lebar=R1&&S1?R1-S1:null;
 const vol=d.slice(-21,-1).map(x=>x.volume).filter(v=>v!=null).sort((a,b)=>a-b);
 const med=vol.length===20?(vol[9]+vol[10])/2:null;
 const spike=med&&c.volume!=null?+(c.volume/med).toFixed(2):null;
 const asing=x=>x.foreign_net??(x.foreign_buy!=null&&x.foreign_sell!=null?x.foreign_buy-x.foreign_sell:null);
 const net=asing(c),lima=d.slice(-5).map(asing);
 const verdict=net==null||spike==null?null:spike>=1.5&&net>0?"Akumulasi":spike>=1.5&&net<0?"Distribusi":"Netral";
 const utama=ketemu.find(x=>x.arah!=="netral");
 const batang=utama?d.slice(utama.i-utama.n+1,utama.i+1):[];
 return {tanggal:c.date,harga:c.close,
  regime:!ma50?"Data belum cukup untuk MA50":c.close>ma20&&ma20>ma50?"Tren naik":c.close<ma20&&ma20<ma50?"Tren turun":"Sideways / transisi",
  barang:{verdict,spike,netAsing:net==null?null:Math.round(net/100),net5:lima.every(v=>v!=null)?Math.round(lima.reduce((a,b)=>a+b,0)/100):null},
  pola:ketemu.map(({i,n,...x})=>x),
  zona:{resistance:R1,support:S1,ma20,ma50},
  skenario:{naik:R1?{tembus:R1,target:res[1]??(lebar?R1+lebar:null)}:null,turun:S1?{jebol:S1,target:sup[1]??(lebar?Math.max(1,S1-lebar):null)}:null},
  invalidasi:utama?{pola:utama.nama,harga:utama.arah==="bullish"?Math.min(...batang.map(x=>x.low)):Math.max(...batang.map(x=>x.high)),sisi:utama.arah==="bullish"?"di bawah":"di atas"}:null};
}
