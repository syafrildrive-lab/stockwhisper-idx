'use client';
import {useEffect,useRef,useState} from 'react';
import {STOCKS,formatHarga,generateCandles} from '../../lib/data';
const TF=['1m','5m','15m','1H','1D','1W'];
export default function ChartPage(){
const [ticker,setTicker]=useState('BBCA');const [tf,setTf]=useState('1D');const [showMA,setShowMA]=useState(true);const ref=useRef(null);
const stock=STOCKS.find(s=>s.ticker===ticker)||STOCKS[0];
useEffect(()=>{const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');const rect=canvas.parentElement.getBoundingClientRect();const dpr=window.devicePixelRatio||1;canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
const w=rect.width,h=rect.height,padR=72,volH=90,plotH=h-volH-30,plotW=w-padR;ctx.clearRect(0,0,w,h);
const candles=generateCandles(stock.price,46);const maxP=Math.max(...candles.map(c=>c.high)),minP=Math.min(...candles.map(c=>c.low)),range=(maxP-minP)||1;
const toY=p=>16+((maxP-p)/range)*(plotH-20);const step=plotW/candles.length;
ctx.strokeStyle='rgba(16,185,129,0.14)';ctx.fillStyle='#64748b';ctx.font='11px sans-serif';
for(let i=0;i<=5;i++){const p=minP+range*i/5,y=toY(p);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(plotW,y);ctx.stroke();ctx.fillText(formatHarga(Math.round(p)),plotW+8,y+4);}
candles.forEach((c,i)=>{const x=i*step+step*0.5,up=c.close>=c.open,color=up?'#10b981':'#e11d48';ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,toY(c.high));ctx.lineTo(x,toY(c.low));ctx.stroke();ctx.fillStyle=color;ctx.fillRect(x-step*0.3,toY(Math.max(c.open,c.close)),step*0.6,Math.max(2,Math.abs(toY(c.open)-toY(c.close))));const vh=c.volume/100*(volH-16);ctx.fillStyle=up?'rgba(16,185,129,0.35)':'rgba(225,29,72,0.35)';ctx.fillRect(x-step*0.3,h-vh-6,step*0.6,vh);});
if(showMA){const draw=(period,color)=>{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();candles.forEach((_,i)=>{const sl=candles.slice(Math.max(0,i-period+1),i+1);const avg=sl.reduce((a,x)=>a+x.close,0)/sl.length;const x=i*step+step*0.5,y=toY(avg);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});ctx.stroke();};draw(7,'#f59e0b');draw(18,'#3b82f6');}
},[ticker,tf,showMA,stock.price]);
return(<div><header className="page-header"><div><h1 className="page-title">{stock.ticker} — {formatHarga(stock.price)}</h1><div className="page-date">{stock.name} • Timeframe {tf}</div></div></header>
<div className="glass-card"><div className="chart-toolbar">
<div className="search-box"><span>🔍</span><select value={ticker} onChange={e=>setTicker(e.target.value)} style={{border:'none',background:'transparent',color:'var(--text-main)',fontWeight:700,outline:'none'}}>{STOCKS.map(s=>(<option key={s.ticker} value={s.ticker} style={{color:'#000'}}>{s.ticker}</option>))}</select></div>
<div className="tabs" style={{marginBottom:0}}>{TF.map(t=>(<button key={t} className={`tab-btn ${tf===t?'active':''}`} onClick={()=>setTf(t)}>{t}</button>))}</div>
<button className="btn-primary" onClick={()=>setShowMA(!showMA)}>{showMA?'MA20/MA50: ON':'MA20/MA50: OFF'}</button></div>
<div className="chart-canvas-wrap"><canvas ref={ref}/></div></div></div>);}
