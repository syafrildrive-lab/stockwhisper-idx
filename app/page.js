'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import LogoEmiten from '../components/LogoEmiten';

const CARDS = [['Berita', 'news'], ['Kalender', 'calendar'], ['Broker', 'broker']];
const EMPTY = { Berita: ['Aliran Berita', 'Belum ada berita'], Kalender: ['Kalender', 'Belum ada agenda'], Broker: ['Broker', 'Belum ada data broker'] };
const INDICES = [
  ['IHSG', 'IHSG', 'ihsg'],
  ['IDX LQ45', 'LQ45', 'lq45'],
  ['KOMPAS100', 'KOMPAS100', null]
];
// Belum ada sumber data untuk KOMPAS100, masih contoh.
const CONTOH_KOMPAS100 = { harga: 1104.83, persen: -1.14, sparkline: [32, 21, 19, 13, 9, 14, 11, 12, 23, 19, 20, 18] };

const angka2 = n => n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Spark({ data, up }) {
  if (data.length < 2) return <svg className="spark" aria-hidden="true" />;
  const min = Math.min(...data);
  const range = Math.max(...data) - min;
  // Skala ke tinggi 42: harga tertinggi di atas, sisakan jarak 4 di tepi.
  const pts = data.map((v, i) => `${(i * 160) / (data.length - 1)},${range ? 38 - ((v - min) / range) * 34 : 21}`).join(' ');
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
  const [indices, setIndices] = useState(null); // null = masih memuat

  useEffect(() => {
    fetch('/api/radar')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setIndices(d.indices))
      .catch(() => setIndices({}));
  }, []);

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
          <p className="note">KOMPAS100 masih data contoh.</p>
          <div className="scroller">
            {shown.map(([name, kode, key]) => {
              const d = key ? indices?.[key] : CONTOH_KOMPAS100;
              const ada = d?.harga != null;
              const warna = ada ? (d.persen >= 0 ? 'up' : 'down') : '';
              return (
                <article className="index-card" key={name}>
                  <div className="row"><LogoEmiten ticker={kode} ukuran={28} /><b>{name}</b></div>
                  <div className="big">{ada ? angka2(d.harga) : '—'}</div>
                  <div className={warna}>
                    {ada
                      ? <>{d.persen > 0 ? '+' : ''}{angka2(d.persen)}% <small>hari ini</small></>
                      : <small>{indices ? 'Data tertunda' : 'Memuat…'}</small>}
                  </div>
                  <Spark data={ada ? d.sparkline : []} up={warna === 'up'} />
                </article>
              );
            })}
            {!shown.length && <p className="note">Indeks tidak ditemukan.</p>}
          </div>
        </>
      ) : <div className="empty">Ringkasan saham belum tersedia</div>}

      <h2>{EMPTY[section][0]}</h2>
      <div className="empty">{EMPTY[section][1]}</div>
    </>
  );
}
