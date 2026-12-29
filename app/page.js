'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '../components/Icon';

const CARDS = [['Berita', 'news'], ['Kalender', 'calendar'], ['Broker', 'broker']];
const EMPTY = { Berita: ['Aliran Berita', 'Belum ada berita'], Kalender: ['Kalender', 'Belum ada agenda'], Broker: ['Broker', 'Belum ada data broker'] };
const INDICES = [
  ['IHSG', 'IH', '7.548,25', 0.62, [30, 34, 28, 22, 20, 24, 21, 19, 12, 14, 11, 9]],
  ['IDX LQ45', '45', '912,40', -0.67, [8, 17, 18, 22, 29, 32, 27, 30, 18, 20, 19, 21]],
  ['KOMPAS100', '100', '1.104,83', -1.14, [10, 21, 23, 29, 33, 28, 31, 30, 19, 23, 22, 24]]
];

function Spark({ data, up }) {
  const pts = data.map((y, i) => `${(i * 160) / (data.length - 1)},${y}`).join(' ');
  return (
    <svg className={`spark ${up ? 'up' : 'down'}`} viewBox="0 0 160 42" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,42 ${pts} 160,42`} fill="currentColor" opacity=".12" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function KompasPage() {
  const [section, setSection] = useState('Berita');
  const [tab, setTab] = useState('Ikhtisar');
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState('');
  const shown = INDICES.filter(([n]) => n.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <header className="brandbar">
        <strong>STOCKWHISPER</strong>
        <button className="icon-btn" aria-label="Cari indeks" onClick={() => { setSearch(!search); setQ(''); setTab('Ikhtisar'); }}>
          <Icon name={search ? 'close' : 'search'} />
        </button>
      </header>
      {search && <input className="field" autoFocus placeholder="Cari indeks" value={q} onChange={e => setQ(e.target.value)} />}

      <div className="tiles">
        {CARDS.map(([label, icon]) => (
          <button key={label} aria-pressed={section === label} onClick={() => setSection(label)}>
            <Icon name={icon} size={30} />
            {label}
          </button>
        ))}
      </div>

      <div className="scroller chips">
        <button aria-pressed={tab === 'Ikhtisar'} onClick={() => setTab('Ikhtisar')}>Ikhtisar</button>
        <button aria-pressed={tab === 'Saham'} onClick={() => setTab('Saham')}>Saham</button>
        <Link href="/radar">Radar</Link>
        <Link href="/watchlist">Watchlist</Link>
      </div>

      {tab === 'Ikhtisar' ? (
        <>
          <p className="note">Data contoh, bukan harga pasar.</p>
          <div className="scroller">
            {shown.map(([name, badge, value, pct, data]) => (
              <article className="index-card" key={name}>
                <div className="row"><span className="avatar small">{badge}</span><b>{name}</b></div>
                <div className="big">{value}</div>
                <div className={pct > 0 ? 'up' : 'down'}>
                  {pct > 0 ? '+' : ''}{pct.toFixed(2).replace('.', ',')}% <small>hari ini</small>
                </div>
                <Spark data={data} up={pct > 0} />
              </article>
            ))}
            {!shown.length && <p className="note">Indeks tidak ditemukan.</p>}
          </div>
        </>
      ) : <div className="empty">Ringkasan saham belum tersedia</div>}

      <h2>{EMPTY[section][0]}</h2>
      <div className="empty">{EMPTY[section][1]}</div>
    </>
  );
}
