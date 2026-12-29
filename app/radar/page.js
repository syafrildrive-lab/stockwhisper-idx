'use client';

import { useState } from 'react';

import {
  RADAR_CATEGORIES,
  STOCKS,
  formatHarga,
  formatPersen
} from '../../lib/data';

export default function RadarPage() {
  const [cat, setCat] = useState('Semua');

  const list =
    cat === 'Semua'
      ? STOCKS
      : STOCKS.filter(s => s.category === cat);

  return (
    <div className="radar-page">

      <header className="page-header">
        <div>
          <h1 className="page-title">
            Radar Screener
          </h1>

          <div className="page-date">
            Sinyal teknikal & akumulasi saham IDX
          </div>
        </div>
      </header>

      {/* FILTER CATEGORY */}

      <div className="tabs">
        {RADAR_CATEGORIES.map(c => (
          <button
            key={c}
            className={`tab-btn ${
              cat === c ? 'active' : ''
            }`}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* RADAR RESULTS */}

      <section className="radar-grid">

        {list.map(s => (
          <div
            key={s.ticker}
            className="glass-card"
          >

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800
                  }}
                >
                  {s.ticker}
                </div>

                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-muted)'
                  }}
                >
                  {s.name}
                </div>
              </div>

              <span className="badge badge-up">
                Skor {s.score}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                marginTop: 14
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  fontFamily: 'Outfit, sans-serif'
                }}
              >
                {formatHarga(s.price)}
              </div>

              <div
                className={s.pct >= 0 ? 'up' : 'down'}
                style={{
                  fontWeight: 800,
                  fontSize: 13,
                  whiteSpace: 'nowrap'
                }}
              >
                {formatPersen(s.pct)}
              </div>
            </div>

            <div
              style={{
                marginTop: 12,
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap'
              }}
            >
              <span className="badge badge-warn">
                {s.setup}
              </span>

              <span className="badge badge-up">
                Vol {s.volRatio}x
              </span>
            </div>

            <div className="radar-meta">

              <div>
                <div className="card-label">
                  Entry
                </div>

                <strong>
                  {formatHarga(s.entry)}
                </strong>
              </div>

              <div>
                <div className="card-label">
                  Cutloss
                </div>

                <strong className="down">
                  {formatHarga(s.cutloss)}
                </strong>
              </div>

              <div>
                <div className="card-label">
                  Target
                </div>

                <strong className="up">
                  {formatHarga(s.target)}
                </strong>
              </div>

            </div>

          </div>
        ))}

      </section>

    </div>
  );
}
