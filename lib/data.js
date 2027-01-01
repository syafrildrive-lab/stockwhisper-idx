// BAGIAN INI NANTI DIGANTI FETCH API ASLI
export const IHSG_SUMMARY={price:7548.25,change:46.8,percent:0.62,totalValue:12450000000000,gainers:312,losers:214,sideways:198,foreignNet:842500000000,marketScore:76,history:[7420,7438,7432,7455,7480,7468,7495,7510,7502,7528,7536,7548],volumeBars:[9.2,10.4,8.8,11.1,13.5,10.2,12.0,14.2,11.8,12.45],signals:['MA20 menembus MA50 (Golden Cross) di BBCA & BMRI','RSI oversold mulai rebound pada sektor Tambang (ANTM, MDKA)','MACD golden cross terdeteksi di TLKM timeframe 1D','Akumulasi asing konsisten 4 hari beruntun pada Big Banks']};
const S=(ticker,name,price,pct,volRatio,value,foreignNet,score,category,setup,entry,cutloss,target)=>({ticker,name,price,pct,volRatio,value,foreignNet,score,category,setup,entry,cutloss,target,volume:0});
export const STOCKS=[
S('BBCA','Bank Central Asia Tbk',10350,1.47,1.6,852840000000,312000000000,88,'Akumulasi','Uptrend Kuat',10250,9950,11000),
S('BBRI','Bank Rakyat Indonesia Tbk',5175,2.48,2.1,1009125000000,245000000000,85,'Breakout','Breakout MA50',5100,4880,5650),
S('BMRI','Bank Mandiri Tbk',7050,1.81,1.7,789600000000,198000000000,86,'Akumulasi','Golden Cross',6975,6700,7600),
S('BBNI','Bank Negara Indonesia Tbk',5450,1.39,1.4,250700000000,88000000000,79,'Akumulasi','Higher Low',5400,5175,5900),
S('TLKM','Telkom Indonesia Tbk',2980,2.76,2.3,441040000000,121000000000,82,'Breakout','MACD Cross',2940,2810,3280),
S('ASII','Astra International Tbk',5125,0.98,1.3,271625000000,42000000000,74,'Akumulasi','Sideways Up',5050,4880,5500),
S('GOTO','GoTo Gojek Tokopedia Tbk',72,5.88,3.4,302400000000,65000000000,77,'Volume Spike','Rebound Volume',70,64,86),
S('BUMI','Bumi Resources Tbk',148,8.82,4.1,273800000000,38000000000,84,'ARA Watch','Spike Kuat',144,132,175),
S('ANTM','Aneka Tambang Tbk',1625,3.50,2.6,191750000000,74000000000,81,'Volume Spike','RSI Rebound',1590,1510,1820),
S('MDKA','Merdeka Copper Gold Tbk',2440,4.27,2.8,222040000000,59000000000,80,'Breakout','Break Resisten',2390,2260,2750),
S('ADRO','Alamtri Resources Tbk',2680,-1.11,1.2,171520000000,-24000000000,62,'Saham Tidur Bangun','Retest Support',2640,2520,2950),
S('ICBP','Indofood CBP Sukses Makmur',11850,0.42,1.1,142200000000,18000000000,71,'Akumulasi','Defensive Buy',11700,11300,12600),
S('BREN','Barito Renewables Energy',7825,6.10,2.9,453850000000,91000000000,89,'Multibagger','Momentum Kuat',7650,7200,8900),
S('AMMN','Amman Mineral Internasional',9650,2.12,1.8,328100000000,54000000000,78,'Multibagger','Flag Breakout',9500,9050,10800),
S('PGEO','Pertamina Geothermal Energy',1185,4.87,3.1,93615000000,29000000000,83,'Volume Spike','Bangun Tidur',1150,1085,1350),
S('BRPT','Barito Pacific Tbk',1090,7.92,3.8,234350000000,46000000000,87,'ARA Watch','Breakout Besar',1050,980,1280),
S('KLBF','Kalbe Farma Tbk',1510,-0.66,0.9,42280000000,-8000000000,58,'Saham Tidur Bangun','Konsolidasi',1495,1430,1650),
S('UNVR','Unilever Indonesia Tbk',2190,-1.80,1.3,70080000000,-31000000000,49,'Saham Tidur Bangun','Spekulatif Bawah',2150,2040,2450),
S('PTBA','Bukit Asam Tbk',2790,1.09,1.5,100440000000,21000000000,75,'Akumulasi','Dividen Play',2750,2630,3050),
S('INCO','Vale Indonesia Tbk',3820,3.24,2.2,91680000000,33000000000,79,'Breakout','Bottom Reversal',3740,3560,4250)];
export const RADAR_CATEGORIES=['Semua','Volume Spike','Breakout','Akumulasi','ARA Watch','Saham Tidur Bangun','Multibagger'];
export function formatHarga(n){return Number(n||0).toLocaleString('id-ID');}
export function formatPersen(n){const x=Number(n||0);return `${x>0?'+':''}${x.toFixed(2).replace('.',',')}%`;}
export function formatValue(v){const a=Math.abs(v),s=v<0?'-':'';if(a>=1e12)return `${s}Rp ${(a/1e12).toFixed(2).replace('.',',')} T`;if(a>=1e9)return `${s}Rp ${(a/1e9).toFixed(1).replace('.',',')} M`;return `${s}Rp ${(a/1e6).toFixed(0)} Jt`;}
export function generateCandles(base=10000,count=48){const list=[];let price=base*0.94;for(let i=0;i<count;i++){const change=(Math.sin(i*0.55)*0.012+(i%5===0?0.01:-0.004))*price;const open=price;const close=Math.max(50,Math.round(open+change));list.push({open,high:Math.round(Math.max(open,close)*1.008),low:Math.round(Math.min(open,close)*0.992),close,volume:Math.round(20+Math.abs(Math.sin(i*1.1))*80)});price=close;}return list;}
export const SCREENERS=[
 {id:"spike",nama:"Spike Volume",grup:"Momentum",aturan:"Volume hari ini vs rata-rata 20 hari",label:s=>s.volx.toFixed(1)+"x vol"},
 {id:"breakout",nama:"Breakout",grup:"Momentum",aturan:"Harga tembus high 20 hari + volume",label:s=>"vol "+s.volx.toFixed(1)+"x"},
 {id:"ara",nama:"ARA Watch",grup:"Momentum",aturan:"Mendekati batas ARA + volume meledak",label:s=>"+"+s.chg.toFixed(1)+"%"},
 {id:"naik",nama:"Naik Terbesar",grup:"Momentum",aturan:"Kenaikan % tertinggi hari ini",label:s=>"+"+s.chg.toFixed(2)+"%"},
 {id:"earlyakum",nama:"Early Akumulasi",grup:"Akumulasi",aturan:"Volume naik pelan, harga belum jalan",label:s=>"vol "+s.volx.toFixed(1)+"x"},
 {id:"akum3",nama:"Akumulasi 3 Hari",grup:"Akumulasi",aturan:"Volume naik 3 hari berturut, harga terjaga",label:()=>"3 hari"},
 {id:"tidur",nama:"Saham Tidur Bangun",grup:"Akumulasi",aturan:"Nilai transaksi meledak dari median 20 hari",label:s=>"vol "+s.volx.toFixed(1)+"x"},
 {id:"uang",nama:"Uang Terbesar",grup:"Akumulasi",aturan:"Nilai transaksi terbesar hari ini",label:s=>"Rp"+(s.value/1e9).toFixed(0)+" M"},
 {id:"trend",nama:"Trend Kuat",grup:"Trend",aturan:"Harga di atas EMA20/50, RSI sehat",label:s=>"RSI "+s.rsi},
 {id:"pullback",nama:"Pullback Sehat",grup:"Trend",aturan:"Trend naik, koreksi ke area EMA20",label:s=>"RSI "+s.rsi},
 {id:"earlytrend",nama:"Early Trend",grup:"Trend",aturan:"EMA20 baru cross EMA50",label:s=>"RSI "+s.rsi},
 {id:"reversal",nama:"Early Reversal",grup:"Trend",aturan:"RSI oversold mulai berbalik",label:s=>"RSI "+s.rsi},
 {id:"multibagger",nama:"Multibagger",grup:"Trend",aturan:"Base panjang, fundamental + teknikal",label:s=>"skor "+s.skor},
 {id:"turun",nama:"Turun Terbesar",grup:"Waspada",aturan:"Penurunan % terdalam hari ini",label:s=>s.chg.toFixed(2)+"%"},
];
export const byId=id=>SCREENERS.find(s=>s.id===id);
export const anggota=id=>STOCKS.filter(s=>s.badge.includes(id)).sort((a,b)=>b.skor-a.skor);
export const rp=n=>"Rp"+n.toLocaleString("id-ID");
export const pct=n=>(n>0?"+":"")+n.toFixed(2)+"%";
export const cls=n=>n>0?"up":n<0?"down":"flat";