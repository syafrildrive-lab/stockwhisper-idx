'use client';

import { useState, useEffect } from 'react';
import Icon from '../../components/Icon';
import { STOCKS } from '../../lib/data';

export default function ChartPage() {
  const [ticker, setTicker] = useState('BBCA');
  useEffect(() => { try { localStorage.setItem('sw-ticker-aktif', ticker); } catch {} }, [ticker]);
  const [tf, setTf] = useState('1H');

  return (
    <>
      <header className="titlebar">
        <h1>Grafik</h1>
        <select className="field auto" aria-label="Pilih saham" value={ticker} onChange={e => setTicker(e.target.value)}>
          {STOCKS.map(s => <option key={s.ticker}>{s.ticker}</option>)}
        </select>
      </header>
      <div className="scroller chips">
        {['1H', '1M', '1B', '3B', '1T'].map(x => (
          <button key={x} aria-pressed={tf === x} onClick={() => setTf(x)}>{x}</button>
        ))}
      </div>
      <div className="empty chart-area">
        <Icon name="chart" size={40} />
        Grafik {ticker} ({tf}) belum tersambung ke data
      </div>
    </>
  );
}
