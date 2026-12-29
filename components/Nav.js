'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import {IHSG_SUMMARY,formatHarga,formatPersen} from '../lib/data';
const MENU=[{href:'/',label:'Dashboard',icon:'📊'},{href:'/radar',label:'Radar',icon:'📡'},{href:'/chart',label:'Chart',icon:'📈'},{href:'/watchlist',label:'Watchlist',icon:'⭐'}];
export default function Nav(){const pathname=usePathname();const [dark,setDark]=useState(false);const [open,setOpen]=useState(false);
useEffect(()=>{if(localStorage.getItem('sw_theme')==='dark'){setDark(true);document.documentElement.setAttribute('data-theme','dark');}},[]);
const toggle=()=>{const n=!dark;setDark(n);document.documentElement.setAttribute('data-theme',n?'dark':'light');localStorage.setItem('sw_theme',n?'dark':'light');};
return(<><div className={`mobile-backdrop ${open?'show':''}`} onClick={()=>setOpen(false)}/>
<aside className={`sidebar ${open?'open':''}`}>
<div className="brand-box" onClick={()=>setOpen(!open)}><div className="brand-title"><span className="brand-dot"/><span className="brand-text">STOCKWHISPER</span></div><div className="brand-sub brand-text">IDX SCREENER RADAR</div></div>
<nav className="nav-list">{MENU.map(m=>(<Link key={m.href} href={m.href} className={`nav-link ${pathname===m.href?'active':''}`} onClick={()=>setOpen(false)}><span className="nav-icon">{m.icon}</span><span className="nav-text">{m.label}</span></Link>))}</nav>
<button className="theme-btn" onClick={toggle}><span>{dark?'☀️':'🌙'}</span> <span className="theme-text">{dark?'Mode Terang':'Mode Gelap'}</span></button>
<div className="ihsg-mini"><div className="ihsg-mini-label">IHSG Live</div><div className="ihsg-mini-val">{formatHarga(IHSG_SUMMARY.price)}</div><div className="ihsg-mini-chg">+{formatHarga(IHSG_SUMMARY.change)} ({formatPersen(IHSG_SUMMARY.percent)})</div></div>
</aside></>);}
