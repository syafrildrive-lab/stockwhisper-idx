'use client';

import { useEffect, useState } from 'react';
import LogoEmiten from '../../components/LogoEmiten';
import { formatHarga, formatPersen } from '../../lib/data';

const SCREENS = ['Lonjakan volume', 'Breakout', 'Akumulasi', 'ARA watch', 'Saham tidur bangun'];

const jamWIB = iso => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(11, 16);
const desimal = n => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function RadarPage() {
  const [data, setData] = useState(null); // null = masih memuat
  const [screen, setScreen] = useState('Lonjakan volume');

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
      <div className="scroller chips">
        {SCREENS.map(name => (
          <button key={name} aria-pressed={screen === name} onClick={() => setScreen(name)}>{name}</button>
        ))}
      </div>
      {screen === 'Lonjakan volume' ? (
        <>
          {!rows.length && <p className="note">{data ? 'Contoh susunan. Belum ada sinyal.' : 'Memindai pasar…'}</p>}
          <ul className="list">
            {rows.map(s => (
              <li key={s.ticker}>
                <LogoEmiten ticker={s.ticker} />
                <span className="grow"><b>{s.ticker}</b><small>VS {desimal(s.vs)}x · {formatHarga(s.lot)} lot</small></span>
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
