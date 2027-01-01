"use client";
import {useEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import AiPanel from "./AiPanel";

const KUNCI="sw-ai-posisi", DIAM=3000;
const UKURAN=48, TEPI=14, ATAS=12;
// batas bawah diukur dari toolbar
const batasY=y=>{const t=document.querySelector(".toolbar");const max=(t?t.getBoundingClientRect().top:window.innerHeight-90)-UKURAN-8;return Math.max(ATAS,Math.min(y,max));};

export default function FloatingMenu(){
 const path=usePathname()||"";
 // Pagar: hanya project yang memasang NEXT_PUBLIC_AI_PANEL=1
 if(process.env.NEXT_PUBLIC_AI_PANEL!=="1"||path==="/ai"||path.startsWith("/ai/"))return null;
 return <Tombol/>;
}

function Tombol(){
 const [aktif,setAktif]=useState(false);
 const [buka,setBuka]=useState(false);
 const [pos,setPos]=useState(null); // {sisi,y}
 const [seret,setSeret]=useState(null); // {x,y} selama drag
 const waktu=useRef(null), geser=useRef(null), baruGeser=useRef(false);

 const tidur=()=>{clearTimeout(waktu.current);waktu.current=setTimeout(()=>setAktif(false),DIAM);};
 const bangun=()=>{setAktif(true);tidur();};

 useEffect(()=>{
  try{const v=JSON.parse(localStorage.getItem(KUNCI));if(v&&Number.isFinite(v.y))setPos({sisi:v.sisi==="kiri"?"kiri":"kanan",y:batasY(v.y)});}catch(e){}
  let jeda;
  const gulir=()=>{clearTimeout(jeda);jeda=setTimeout(bangun,150);}; // selesai scroll
  const ukur=()=>setPos(p=>p&&{...p,y:batasY(p.y)});
  window.addEventListener("scroll",gulir,{capture:true,passive:true});
  window.addEventListener("resize",ukur);
  return ()=>{clearTimeout(jeda);clearTimeout(waktu.current);
   window.removeEventListener("scroll",gulir,{capture:true});window.removeEventListener("resize",ukur);};
 },[]);

 useEffect(()=>{
  if(!buka)return;
  const esc=e=>{if(e.key==="Escape")setBuka(false);};
  window.addEventListener("keydown",esc);
  return ()=>window.removeEventListener("keydown",esc);
 },[buka]);

 function turun(e){
  e.currentTarget.setPointerCapture(e.pointerId);
  const r=e.currentTarget.getBoundingClientRect();
  geser.current={x:e.clientX,y:e.clientY,kiri:r.left,atas:r.top,pindah:false};
  baruGeser.current=false;clearTimeout(waktu.current);setAktif(true);
 }
 function jalan(e){
  const g=geser.current;if(!g)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(Math.hypot(dx,dy)>=6)g.pindah=true;
  if(g.pindah){g.akhir={x:Math.max(0,Math.min(g.kiri+dx,document.documentElement.clientWidth-UKURAN)),y:batasY(g.atas+dy)};setSeret(g.akhir);}
 }
 function lepas(){
  const g=geser.current;if(!g)return;
  geser.current=null;baruGeser.current=g.pindah;tidur();setSeret(null);
  if(!g.pindah)return;
  const p={sisi:g.akhir.x+UKURAN/2<document.documentElement.clientWidth/2?"kiri":"kanan",y:g.akhir.y};
  setPos(p);try{localStorage.setItem(KUNCI,JSON.stringify(p));}catch(e){}
 }
 const gaya=seret?{left:seret.x,top:seret.y,right:"auto",bottom:"auto",transition:"none"}
  :pos?{left:pos.sisi==="kiri"?TEPI:`calc(100% - ${TEPI+UKURAN}px)`,top:pos.y,right:"auto",bottom:"auto"}:undefined;

 return <>
  <style>{CSS}</style>
  <button type="button" className={"sw-ai"+(aktif?" aktif":"")} aria-label="Buka AI StockWhisper"
   style={gaya}
   onPointerDown={turun} onPointerMove={jalan} onPointerUp={lepas} onPointerCancel={lepas}
   onClick={()=>{if(baruGeser.current){baruGeser.current=false;return;}setBuka(true);}}>
   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M10 4c.8 4.6 2.4 6.2 7 7-4.6.8-6.2 2.4-7 7-.8-4.6-2.4-6.2-7-7 4.6-.8 6.2-2.4 7-7z"/>
    <path d="M18 3v5M15.500 5.500h5M18.500 17v4M16.500 19h4"/>
   </svg>
  </button>
  {buka&&<AiPanel tutup={()=>setBuka(false)}/>}
 </>;
}

const CSS=`
.sw-ai{position:fixed;right:14px;bottom:calc(112px + env(safe-area-inset-bottom,0px));z-index:60;width:48px;height:48px;padding:0;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:var(--muted-foreground,#94a3b8);opacity:.5;cursor:pointer;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:background-color .25s,color .25s,opacity .25s,box-shadow .25s,left .2s,top .2s}
.sw-ai.aktif{background:var(--primary,#3b82f6);color:#fff;opacity:1;box-shadow:0 4px 14px rgba(37,99,235,.45)}
@media(prefers-reduced-motion:reduce){.sw-ai{animation:none;transition:none}}
`;
