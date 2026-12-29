'use client';

import { useState } from 'react';

import {
  IHSG_SUMMARY,
  STOCKS,
  formatHarga,
  formatPersen,
  formatValue
} from '../lib/data';

export default function DashboardPage() {
  const [query, setQuery] = useState('');

  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const filtered = STOCKS.filter(
    s =>
      s.ticker.toLowerCase().includes(query.toLowerCase()) ||
      s.name.toLowerCase().includes(query.toLowerCase())
  );

  const topGainers = [...filtered]
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 5);

  const topVolume = [...filtered]
    .sort((a, b) => b.volRatio - a.volRatio)
    .slice(0, 5);

  const hist = IHSG_SUMMARY.history;
  const minH = Math.min(...hist);
  const maxH = Math.max(...hist);

  const pts = hist
    .map(
      (v, i) =>
        `${(i / (hist.length - 1)) * 520},${
          160 - ((v - minH) / ((maxH - minH) || 1)) * 130
        }`
    )
    .join(' ');

  const total =
    IHSG_SUMMARY.gainers +
    IHSG_SUMMARY.losers +
    IHSG_SUMMARY.sideways;

  const gPct = (IHSG_SUMMARY.gainers / total) * 100;
  const lPct = (IHSG_SUMMARY.losers / total) * 100;

  return (
    <div className="dashboard-page">

      {/* HEADER */}

      <header className="page-header">
        <div>
          <h1 className="page-title">Market Overview</h1>

          <div className="page-date">
            {today} • Sesi IDX
          </div>
        </div>

        <div className="search-box">
          <span>🔍</span>

          <input
            placeholder="Cari ticker (BBCA, TLKM)..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
      </header>

      {/* MARKET STATISTICS */}

      <section className="stats-grid">

        <div className="glass-card">
          <div className="card-label">IHSG</div>

          <div className="stat-val">
            {formatHarga(IHSG_SUMMARY.price)}
          </div>

          <div className="stat-sub up">
            {formatPersen(IHSG_SUMMARY.percent)} hari ini
          </div>
        </div>

        <div className="glass-card">
          <div className="card-label">Total Value</div>

          <div className="stat-val">
            {formatValue(IHSG_SUMMARY.totalValue)}
          </div>

          <div className="stat-sub">
            Likuiditas pasar aktif
          </div>
        </div>

        <div className="glass-card">
          <div className="card-label">Gainers vs Losers</div>

          <div className="stat-val">
            <span className="up">
              {IHSG_SUMMARY.gainers}
            </span>
            {' / '}
            <span className="down">
              {IHSG_SUMMARY.losers}
            </span>
          </div>

          <div className="stat-sub">
            Sideways: {IHSG_SUMMARY.sideways} emiten
          </div>
        </div>

        <div className="glass-card">
          <div className="card-label">Foreign Net</div>

          <div className="stat-val up">
            {formatValue(IHSG_SUMMARY.foreignNet)}
          </div>

          <div className="stat-sub up">
            Akumulasi bersih asing
          </div>
        </div>

      </section>

      {/* IHSG CHART & MARKET SCORE */}

      <section className="main-grid">

        <div className="glass-card">
          <div className="card-label">
            Grafik Area IHSG
          </div>

          <svg
            viewBox="0 0 520 180"
            style={{
              width: '100%',
              height: 190,
              marginTop: 12
            }}
          >
            <defs>
              <linearGradient
                id="g"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#10b981"
                  stopOpacity="0.45"
                />

                <stop
                  offset="100%"
                  stopColor="#10b981"
                  stopOpacity="0.02"
                />
              </linearGradient>
            </defs>

            <polygon
              points={`0,175 ${pts} 520,175`}
              fill="url(#g)"
            />

            <polyline
              points={pts}
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div
          className="glass-card"
          style={{ textAlign: 'center' }}
        >
          <div className="card-label">
            Skor Market (0–100)
          </div>

          <div
            style={{
              margin: '14px auto',
              width: 150,
              height: 150,
              borderRadius: '50%',

              background: `conic-gradient(
                #10b981 ${IHSG_SUMMARY.marketScore * 3.6}deg,
                rgba(16,185,129,0.14) 0deg
              )`,

              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',

                background: 'var(--bg-main)',

                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 800
                }}
              >
                {IHSG_SUMMARY.marketScore}
              </span>

              <span
                style={{
                  fontSize: 11,
                  color: 'var(--up)',
                  fontWeight: 700
                }}
              >
                BULLISH
              </span>
            </div>
          </div>

          <div
            style={{
              fontSize: 12,
              color: 'var(--text-muted)'
            }}
          >
            RSI oversold rebound • MACD golden cross •
            MA20 menembus MA50
          </div>
        </div>

      </section>

      {/* MARKET ACTIVITY */}

      <section className="sub-grid">

        <div className="glass-card">
          <div className="card-label">
            Volume Harian (Triliun Rp)
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 8,
              height: 120,
              marginTop: 16
            }}
          >
            {IHSG_SUMMARY.volumeBars.map((v, i) => (
              <div
                key={i}
                title={`${v} T`}
                style={{
                  flex: 1,
                  height: `${(v / 15) * 100}%`,

                  background:
                    'linear-gradient(180deg,#34d399,#059669)',

                  borderRadius: '8px 8px 4px 4px'
                }}
              />
            ))}
          </div>
        </div>

        <div
          className="glass-card"
          style={{ textAlign: 'center' }}
        >
          <div className="card-label">
            Distribusi Pasar
          </div>

          <div
            style={{
              width: 110,
              height: 110,
              borderRadius: '50%',
              margin: '14px auto',

              background: `conic-gradient(
                #10b981 0% ${gPct}%,
                #e11d48 ${gPct}% ${gPct + lPct}%,
                #94a3b8 ${gPct + lPct}% 100%
              )`
            }}
          />

          <div style={{ fontSize: 12 }}>
            <span className="up">
              Naik {gPct.toFixed(0)}%
            </span>

            {' • '}

            <span className="down">
              Turun {lPct.toFixed(0)}%
            </span>
          </div>
        </div>

        <div className="glass-card">
          <div className="card-label">
            Sinyal Screener Terbaru
          </div>

          {IHSG_SUMMARY.signals.map((s, i) => (
            <div className="signal-item" key={i}>
              <span>{s}</span>

              <span className="badge badge-up">
                LIVE
              </span>
            </div>
          ))}
        </div>

      </section>

      {/* STOCK TABLES */}

      <section className="tables-grid">

        <div className="glass-card">
          <div className="card-label">
            Top Gainers
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Harga</th>
                  <th>%</th>
                  <th>Value</th>
                </tr>
              </thead>

              <tbody>
                {topGainers.map(s => (
                  <tr key={s.ticker}>
                    <td>
                      <strong>{s.ticker}</strong>
                    </td>

                    <td>{formatHarga(s.price)}</td>

                    <td className="up">
                      <strong>{formatPersen(s.pct)}</strong>
                    </td>

                    <td>{formatValue(s.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card">
          <div className="card-label">
            Top Volume Spike
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Vol Ratio</th>
                  <th>Skor</th>
                  <th>Setup</th>
                </tr>
              </thead>

              <tbody>
                {topVolume.map(s => (
                  <tr key={s.ticker}>
                    <td>
                      <strong>{s.ticker}</strong>
                    </td>

                    <td>
                      <span className="badge badge-warn">
                        {s.volRatio}x
                      </span>
                    </td>

                    <td>
                      <strong>{s.score}</strong>
                    </td>

                    <td>{s.setup}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </section>

    </div>
  );
}
