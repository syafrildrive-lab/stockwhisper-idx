'use client';

import { useEffect, useState } from 'react';

import {
  STOCKS,
  formatHarga,
  formatPersen,
  formatValue
} from '../../lib/data';

export default function WatchlistPage() {
  const [tickers, setTickers] = useState([
    'BBCA',
    'BBRI',
    'TLKM',
    'ANTM'
  ]);

  const [input, setInput] = useState('');

  useEffect(() => {
    try {
      const s = localStorage.getItem(
        'stockwhisper_watchlist'
      );

      if (s) {
        setTickers(JSON.parse(s));
      }
    } catch (e) {}
  }, []);

  const save = n => {
    setTickers(n);

    localStorage.setItem(
      'stockwhisper_watchlist',
      JSON.stringify(n)
    );
  };

  const add = e => {
    e.preventDefault();

    const t = input.trim().toUpperCase();

    if (t && !tickers.includes(t)) {
      save([t, ...tickers]);
    }

    setInput('');
  };

  return (
    <div className="watchlist-page">

      {/* HEADER */}

      <header className="page-header">
        <div>
          <h1 className="page-title">
            Watchlist
          </h1>

          <div className="page-date">
            Tersimpan otomatis di browser
          </div>
        </div>
      </header>

      {/* ADD TICKER */}

      <div
        className="glass-card"
        style={{ marginBottom: 20 }}
      >
        <form
          onSubmit={add}
          className="watchlist-form"
        >
          <div className="search-box watchlist-input">
            <span>➕</span>

            <input
              placeholder="Kode ticker (GOTO, BREN)..."
              value={input}
              onChange={e => setInput(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
          >
            Tambah Ticker
          </button>
        </form>
      </div>

      {/* WATCHLIST TABLE */}

      <div className="glass-card">

        <div className="card-label">
          Daftar Pantauan ({tickers.length} Emiten)
        </div>

        <div className="table-wrap">

          <table className="watchlist-table">

            <thead>
              <tr>
                <th>Ticker</th>
                <th>Harga</th>
                <th>%</th>
                <th>Value</th>
                <th>Skor</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {tickers.map(t => {
                const s = STOCKS.find(
                  x => x.ticker === t
                );

                return (
                  <tr key={t}>

                    <td>
                      <strong>{t}</strong>
                    </td>

                    <td>
                      {s ? formatHarga(s.price) : '-'}
                    </td>

                    <td
                      className={
                        s && s.pct >= 0
                          ? 'up'
                          : 'down'
                      }
                    >
                      {s ? formatPersen(s.pct) : '-'}
                    </td>

                    <td>
                      {s ? formatValue(s.value) : '-'}
                    </td>

                    <td>
                      {s ? s.score : '-'}
                    </td>

                    <td>
                      <button
                        className="btn-danger"
                        onClick={() =>
                          save(
                            tickers.filter(
                              x => x !== t
                            )
                          )
                        }
                      >
                        Hapus
                      </button>
                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
}
