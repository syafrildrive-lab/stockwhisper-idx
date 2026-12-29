'use client';

import { useEffect, useState } from 'react';
import { formatHarga, formatPersen } from '../../lib/data';

const COLORS = ['#2962ff', '#f7931a', '#00897b', '#7e57c2', '#c2185b', '#455a64'];
const LAIN = ['Breakout', 'Akumulasi', 'ARA watch', 'Saham tidur bangun'];

const jamWIB = iso => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(11, 16);
const desimal = n => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function RadarPage() {
  const [data, setData] = useState(null); // null = masih memuat

  useEffect(() => {
    fetch('/api/radar')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setData({ volumeSpike: [] }));
  }, []);

  const rows = data?.volumeSpike || [];

  return (
    <>
      <header className="titlebar"><h1>Radar</h1></header>
      {!rows.length && <p className="note">Contoh susunan. Belum ada sinyal.</p>}
      <ul className="list">
        <li>
          <span className="avatar skeleton" />
          <span className="grow">
            <b>Lonjakan volume</b>
            {!rows.length && <small>{data ? 'Data tertunda, coba lagi sebentar' : 'Memindai pasar…'}</small>}
          </span>
          {!data && <span className="skeleton bar" />}
        </li>
        {rows.map(s => (
          <li key={s.ticker}>
            <span className="avatar" style={{ background: COLORS[(s.ticker.charCodeAt(1) + s.ticker.charCodeAt(3)) % COLORS.length] }}>{s.ticker.slice(0, 2)}</span>
            <span className="grow"><b>{s.ticker}</b><small>VS {desimal(s.vs)}x · {formatHarga(s.lot)} lot</small></span>
            <span className="price">
              Rp{formatHarga(s.harga)}
              <span className={`badge ${s.persen > 0 ? 'up' : s.persen < 0 ? 'down' : ''}`}>{formatPersen(s.persen)}</span>
            </span>
          </li>
        ))}
      </ul>
      {rows.length > 0 && <p className="note">Data tertunda ±15 menit · diperbarui {jamWIB(data.waktu)} WIB</p>}
      <ul className="list">
        {LAIN.map(name => (
          <li key={name}>
            <span className="avatar skeleton" />
            <span className="grow"><b>{name}</b><small>Menunggu data</small></span>
            <span className="skeleton bar" />
          </li>
        ))}
      </ul>
    </>
  );
}
