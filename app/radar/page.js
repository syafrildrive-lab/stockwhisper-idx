'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import LogoEmiten from '../../components/LogoEmiten';
import { formatHarga, formatPersen } from '../../lib/data';

const SCREENS = ['Lonjakan volume', 'Breakout', 'Akumulasi', 'ARA watch', 'Saham tidur bangun'];

const jamWIB = iso => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(11, 16);
const desimal = n => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Data terakhir disimpan selama app terbuka, supaya daftar langsung tampil saat kembali ke tab ini.
let simpanan = null;

export default function RadarPage() {
  const [data, setData] = useState(simpanan); // null = belum ada data
  const [memuat, setMemuat] = useState(true);
  const [screen, setScreen] = useState('Lonjakan volume');

  useEffect(() => {
    fetch('/api/radar')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => { simpanan = d; setData(d); })
      .catch(() => setData(simpanan || { volumeSpike: [] }))
      .finally(() => setMemuat(false));
  }, []);

  const rows = data?.volumeSpike || [];

  return (
    <>
      <header className="titlebar">
        <h1>Radar</h1>
        <span className="loader-box">{memuat && <div className="loader" role="status" aria-label="Memuat data"></div>}</span>
      </header>
      <div className="scroller chips">
        {SCREENS.map(name => (
          <button key={name} aria-pressed={screen === name} onClick={() => setScreen(name)}>{name}</button>
        ))}
      </div>
      {screen === 'Lonjakan volume' ? (
        <>
          {data && !rows.length && <p className="note">Contoh susunan. Belum ada sinyal.</p>}
          <ul className="list">
            {rows.map(s => (
              <li key={s.ticker}>
                <Link className="emiten" href={`/saham/${s.ticker}`}>
                  <LogoEmiten ticker={s.ticker} />
                  <span className="grow"><b>{s.ticker}</b><small>VS {desimal(s.vs)}x · {formatHarga(s.lot)} lot</small></span>
                </Link>
                <span className="price">
                  Rp{formatHarga(s.harga)}
                  <span className={`badge ${s.persen > 0 ? 'up' : s.persen < 0 ? 'down' : ''}`}>{formatPersen(s.persen)}</span>
                </span>
              </li>
            ))}
          </ul>
          {rows.length > 0 && <p className="note">Data tertunda ±15 menit · diperbarui {jamWIB(data.waktu)} WIB</p>}
        </>
      ) : (
        <div className="empty">Menunggu data</div>
      )}
    </>
  );
}
