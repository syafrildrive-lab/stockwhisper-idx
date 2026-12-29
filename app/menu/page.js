'use client';

import { useEffect, useState } from 'react';

export default function MenuPage() {
  const [theme, setTheme] = useState('system');
  useEffect(() => setTheme(window.swTheme.get()), []);

  const pick = value => { window.swTheme.set(value); setTheme(value); };

  return (
    <>
      <header className="titlebar"><h1>Menu</h1></header>
      <section className="card row profile">
        <span className="avatar">SW</span>
        <span className="grow"><b>STOCKWHISPER</b><small>Screener saham IDX</small></span>
      </section>
      <h2>Pengaturan</h2>
      <section className="card">
        <b>Tema</b>
        <div className="segment">
          {[['dark', 'Gelap'], ['light', 'Terang'], ['system', 'Ikuti sistem']].map(([v, label]) => (
            <button key={v} aria-pressed={theme === v} onClick={() => pick(v)}>{label}</button>
          ))}
        </div>
      </section>
      <h2>Tentang</h2>
      <section className="card">StockWhisper versi 1.0. Tampilan awal dengan data contoh, bukan rekomendasi beli atau jual.</section>
    </>
  );
}
