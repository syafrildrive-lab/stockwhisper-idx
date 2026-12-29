'use client';

import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { STOCKS, formatHarga, formatPersen } from '../../lib/data';

const KEY = 'stockwhisper_watchlist';
const LISTS = { 'Perbankan': ['BBCA', 'BBRI', 'BMRI', 'BBNI'], 'Energi & tambang': ['ADRO', 'PTBA', 'ANTM', 'MDKA', 'INCO'] };
const COLORS = ['#2962ff', '#f7931a', '#00897b', '#7e57c2', '#c2185b', '#455a64'];

export default function WatchlistPage() {
  const [mine, setMine] = useState(['BBCA', 'BBRI', 'TLKM', 'ANTM']);
  const [tab, setTab] = useState('Daftar saya');
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState('');

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(s)) setMine(s);
    } catch (e) {}
  }, []);

  const save = list => {
    setMine(list);
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  };

  const add = e => {
    e.preventDefault();
    const t = input.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(t) && !mine.includes(t)) save([t, ...mine]);
    setInput('');
  };

  const own = tab === 'Daftar saya';
  const rows = own ? mine : LISTS[tab];

  return (
    <>
      <header className="titlebar">
        <h1>Watchlist</h1>
        <button className="icon-btn solid" aria-label={adding ? 'Selesai' : 'Tambah saham'}
          onClick={() => { setAdding(!adding); setTab('Daftar saya'); }}>
          <Icon name={adding ? 'close' : 'plus'} />
        </button>
      </header>

      {adding && (
        <form className="row" onSubmit={add}>
          <input className="field" autoFocus maxLength={4} placeholder="Kode saham, mis. GOTO" value={input} onChange={e => setInput(e.target.value)} />
          <button className="primary">Tambah</button>
        </form>
      )}

      <div className="scroller tabs">
        {['Daftar saya', ...Object.keys(LISTS)].map(name => (
          <button key={name} aria-pressed={tab === name} onClick={() => { setTab(name); setAdding(false); }}>{name}</button>
        ))}
      </div>
      <p className="note">Harga contoh, bukan harga pasar.</p>

      <div className="cols"><span>SIMBOL</span><span>TERAKHIR · PERUB.%</span></div>

      <ul className="list watch">
        {rows.map(t => {
          const s = STOCKS.find(x => x.ticker === t);
          return (
            <li key={t}>
              <span className="avatar" style={{ background: COLORS[(t.charCodeAt(1) + t.charCodeAt(3)) % COLORS.length] }}>{t.slice(0, 2)}</span>
              <span className="grow"><b>{t}</b><small>{s ? s.name : 'Belum ada data'}</small></span>
              {s && (
                <span className="price">
                  {formatHarga(s.price)}
                  <span className={`badge ${s.pct >= 0 ? 'up' : 'down'}`}>{formatPersen(s.pct)}</span>
                </span>
              )}
              {adding && own && (
                <button className="icon-btn" aria-label={`Hapus ${t}`} onClick={() => save(mine.filter(x => x !== t))}>
                  <Icon name="close" size={18} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!rows.length && <div className="empty">Daftar kosong. Ketuk tombol tambah.</div>}
    </>
  );
}
