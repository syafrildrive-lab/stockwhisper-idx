'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import LogoEmiten from '../../../components/LogoEmiten';
import { formatHarga, formatPersen } from '../../../lib/data';

const KEY = 'stockwhisper_watchlist';
const AWAL = ['BBCA', 'BBRI', 'TLKM', 'ANTM'];
const FRAME = ['1D', '5D', '1M', '3M', 'YTD', '1Y', '5Y'];
const simpanan = new Map();

const rp = n => (n == null ? '—' : formatHarga(Math.round(n)));
const tgl = (t, opsi) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...opsi }).format(t);
const sejak = t => {
  const m = Math.max(1, Math.floor((Date.now() / 1000 - t) / 60));
  return m < 60 ? `${m} mnt` : m < 1440 ? `${Math.floor(m / 60)} jam` : `${Math.floor(m / 1440)} hr`;
};

const PERIODE = ['Daily', 'Weekly', 'Monthly'];
const arahDari = d => (d > 0 ? 'up' : d < 0 ? 'down' : 'sama');
const ringkas = n => {
  if (n == null) return '—';
  const [bagi, unit] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']].find(([b]) => Math.abs(n) >= b) || [1, ''];
  return (n / bagi).toFixed(unit ? 2 : 0) + unit;
};
const tambah = (a, b) => (a == null || b == null ? null : a + b);

// Menggabungkan baris harian (terbaru dulu) per periode.
function susun(historis, periode, idx) {
  const grup = [];
  let kunciLalu;
  for (const h of [...historis].reverse()) {
    const d = new Date(`${h.tanggal}T00:00:00Z`);
    if (periode === 'Weekly') d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // Senin
    const kunci = periode === 'Daily' ? h.tanggal : periode === 'Monthly' ? h.tanggal.slice(0, 7) : d.toISOString().slice(0, 10);
    if (kunci !== kunciLalu) grup.push({ ...h });
    else {
      const g = grup.at(-1);
      Object.assign(g, { open: g.open ?? h.open, high: Math.max(g.high, h.high), low: Math.min(g.low, h.low), close: h.close });
      for (const k of ['volume', 'value', 'freq', 'fb', 'fs', 'foreign_net']) g[k] = tambah(g[k], h[k]);
    }
    kunciLalu = kunci;
  }
  // IDX: rata-rata asli. Cadangan Yahoo: (High + Low + Close) / 3.
  const baris = grup.map(g => ({ ...g, avg: Math.round(idx && g.volume ? g.value / g.volume : (g.high + g.low + g.close) / 3) }));
  // Minggu/bulan tertua terpotong batas data, jadi tidak ditampilkan.
  return (periode === 'Daily' ? baris : baris.slice(1)).reverse();
}

function dariApi(baris) {
  return baris.map((b, i) => ({
    tanggal: b.date, open: b.open, high: b.high, low: b.low, close: b.close,
    prev: baris[i + 1]?.close ?? null,
    volume: b.volume, value: b.value, freq: b.frequency,
    foreign_net: b.foreign_net ?? null,
    fb: b.foreign_buy ?? null, fs: b.foreign_sell ?? null,
    foreign_value: true
  }));
}

const KOLOM = ['Date', 'Close', 'Change', 'Value', 'Freq', 'Foreign', 'Volume', 'F Buy', 'F Sell', 'Open', 'High', 'Low', 'Avg'];
// Lebar dalam % layar: empat kolom pertama pas 100%.
const LEBAR = [20, 17, 38, 25, ...Array(9).fill(22)];
const TOTAL = LEBAR.reduce((a, b) => a + b);

function Tabel({ baris, idx }) {
  const lot = n => ringkas(n == null ? null : n / 100);
  const fval = (n, rupiah) => (n == null ? '—' : rupiah ? ringkas(n) : lot(n));
  return (
    <div className="sh-geser">
      <table className="sh-tabel" style={{ width: `${TOTAL}%` }}>
        <colgroup>{LEBAR.map((w, i) => <col key={i} style={{ width: `${(w / TOTAL) * 100}%` }} />)}</colgroup>
        <thead><tr>{KOLOM.map(h => <th key={h}>{h === 'Value' && !idx ? 'Value*' : h}</th>)}</tr></thead>
        <tbody>
          {baris.map(b => {
            const d = b.prev == null ? null : b.close - b.prev;
            const asing = b.foreign_net ?? (b.fb == null || b.fs == null ? null : b.fb - b.fs);
            const fr = !!b.foreign_value;
            const sel = n => <td className={n == null || d == null ? 'sama' : arahDari(n - b.prev)}>{rp(n)}</td>;
            return (
              <tr key={b.tanggal}>
                <td>{tgl(Date.parse(b.tanggal), { day: 'numeric', month: 'short', year: '2-digit' })}</td>
                {sel(b.close)}
                <td className={arahDari(d)}>{d == null ? '—' : `${d > 0 ? '+' : ''}${formatHarga(d)} (${formatPersen((d / b.prev) * 100)})`}</td>
                <td>{ringkas(b.value)}</td>
                <td>{ringkas(b.freq)}</td>
                <td className={arahDari(asing)}>{fval(asing, fr)}</td>
                <td>{lot(b.volume)}</td>
                <td>{fval(b.fb, fr)}</td>
                <td>{fval(b.fs, fr)}</td>
                {sel(b.open)}{sel(b.high)}{sel(b.low)}{sel(b.avg)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Pill geser: kelas .pill yang sama dengan menu bawah.
function Segmen({ pilihan, aktif, pilih }) {
  return (
    <div className="seg">
      <span className="pill" style={{ width: `calc((100% - 10px)/${pilihan.length})`, transform: `translateX(${pilihan.indexOf(aktif) * 100}%)` }} />
      {pilihan.map(p => <button key={p} aria-pressed={p === aktif} onClick={() => pilih(p)}>{p}</button>)}
    </div>
  );
}

function Grafik({ titik, prev, frame }) {
  const [i, setI] = useState(null);
  useEffect(() => setI(null), [frame]);
  if (titik.length < 2) return <div className="sh-kosong">Data grafik belum tersedia</div>;
  const nilai = titik.map(p => p[1]);
  const min = Math.min(prev, ...nilai), max = Math.max(prev, ...nilai);
  const x = n => (n / (titik.length - 1)) * 100;
  const y = v => (max === min ? 50 : 92 - ((v - min) / (max - min)) * 80);
  const naik = nilai.at(-1) >= (frame === '1D' ? prev : nilai[0]);
  const garis = nilai.map((v, n) => `${x(n)},${y(v)}`).join(' ');
  const sentuh = e => {
    const k = e.currentTarget.getBoundingClientRect();
    setI(Math.round(Math.min(1, Math.max(0, (e.clientX - k.left) / k.width)) * (titik.length - 1)));
  };
  const lepas = () => setI(null);
  const intra = frame === '1D' || frame === '5D';
  return (
    <div className={naik ? 'up' : 'down'} style={{ height: '100%' }} onPointerDown={sentuh} onPointerMove={sentuh} onPointerUp={lepas} onPointerLeave={lepas} onPointerCancel={lepas}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label={`Grafik ${frame}`}>
        <linearGradient id="isi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".35" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <polygon points={`0,100 ${garis} 100,100`} fill="url(#isi)" />
        <line x1="0" x2="100" y1={y(prev)} y2={y(prev)} stroke="var(--muted)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <polyline points={garis} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {i != null && titik[i] && (
        <>
          <span className="sh-titik" style={{ left: `${x(i)}%`, top: `${y(titik[i][1])}%` }} />
          <span className="sh-label" style={{ left: `clamp(80px, ${x(i)}%, calc(100% - 80px))` }}>
            {tgl(titik[i][0] * 1000, intra ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' })} · Rp{rp(titik[i][1])}
          </span>
        </>
      )}
    </div>
  );
}

export default function SahamPage() {
  const ticker = String(useParams().ticker).toUpperCase();
  const router = useRouter();
  const [data, setData] = useState(() => simpanan.get(ticker) || null);
  const [memuat, setMemuat] = useState(true);
  const [frame, setFrame] = useState('1D');
  const [tab, setTab] = useState('Berita');
  const [jumlah, setJumlah] = useState(5);
  const [periode, setPeriode] = useState('Daily');
  const [daftar, setDaftar] = useState(AWAL);
  const [hist, setHist] = useState(null);
  const [histMuat, setHistMuat] = useState(false);
  const [histGagal, setHistGagal] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(s)) setDaftar(s);
    } catch (e) {}
    fetch(`/api/saham/${ticker}`)
      .then(r => r.json())
      .then(d => { if (!d.ok) throw new Error(); simpanan.set(ticker, d); setData(d); })
      .catch(() => {})
      .finally(() => setMemuat(false));
  }, [ticker]);

  useEffect(() => {
    if (tab !== 'Historical Data') return;
    let batal = false;
    setHist(null);
    setHistMuat(true);
    setHistGagal(false);
    fetch(`/api/historical?ticker=${encodeURIComponent(ticker)}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => { if (!d.ok || !Array.isArray(d.historis) || !d.historis.length) throw new Error(); if (!batal) setHist(d.historis); })
      .catch(() => { if (!batal) setHistGagal(true); })
      .finally(() => { if (!batal) setHistMuat(false); });
    return () => { batal = true; };
  }, [ticker, tab]);

  const ada = daftar.includes(ticker);
  const simpan = () => {
    const baru = ada ? daftar.filter(t => t !== ticker) : [ticker, ...daftar];
    setDaftar(baru);
    try { localStorage.setItem(KEY, JSON.stringify(baru)); } catch (e) {}
  };
  const selisih = data ? data.harga - data.prev : 0;
  const arah = selisih > 0 ? 'up' : selisih < 0 ? 'down' : '';
  const s = data?.statistik;
  const baris = tab === 'Historical Data' && hist ? susun(dariApi(hist), periode, true) : [];

  return (
    <>
      <header className="sh-top">
        <button className="icon-btn" aria-label="Kembali" onClick={() => (window.history.length > 1 ? router.back() : router.push('/radar'))}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 12H5M11 5l-7 7 7 7" /></svg>
        </button>
        <b>{ticker}</b>
      </header>
      <div className="sh-head">
        <LogoEmiten ticker={ticker} ukuran={46} />
        <div className="grow"><h1>{ticker}</h1><small>{data?.nama || ' '}</small></div>
        <span className="sh-idx">IDX</span>
      </div>
      <div className="sh-harga">Rp{rp(data?.harga)}</div>
      {data && (
        <div className="row">
          <span className={`badge ${arah}`}>{formatPersen(data.persen)}</span>
          <b className={arah}>{selisih > 0 ? '+' : selisih < 0 ? '−' : ''}Rp{rp(Math.abs(selisih))}</b>
          <small>Tertunda ±15 menit</small>
        </div>
      )}
      {!data && !memuat && <p className="note">Data tertunda. Belum bisa dimuat, coba lagi nanti.</p>}

      <div className="sh-chart">
        {data && <Grafik titik={data.chart[frame]} prev={data.prev} frame={frame} />}
        {memuat && <span className="sh-muat"><div className="loader" role="status" aria-label="Memuat data" /></span>}
      </div>
      <Segmen pilihan={FRAME} aktif={frame} pilih={setFrame} />

      <div className="sh-aksi">
        <button className="grow" onClick={simpan}>{ada ? '✓ Di watchlist' : '+ Tambahkan ke watchlist'}</button>
        <button className="icon-btn" aria-label="Notifikasi (belum aktif)">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" /></svg>
        </button>
      </div>

      {data && (
        <>
          <h2 className="sh-judul">STATISTIK UTAMA</h2>
          <section className="card stat">
            <ul className="list stat">
              {[['Terbuka', rp(s.buka)], ['Tertinggi hari ini', rp(s.tinggi)], ['Terendah hari ini', rp(s.rendah)], ['Penutupan sebelumnya', rp(data.prev)], ['Volume (lot)', rp(s.lot)],
                ['Nilai transaksi (perkiraan)', s.nilai == null ? '—' : `Rp${(s.nilai / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`]].map(([a, b]) => <li key={a}><small>{a}</small><b>{b}</b></li>)}
            </ul>
          </section>

          <div style={{ marginTop: 24 }}><Segmen pilihan={['Berita', 'Historical Data']} aktif={tab} pilih={t => { setTab(t); setJumlah(t === 'Berita' ? 5 : 20); }} /></div>
          {tab === 'Berita' ? (
            <>
              {!data.berita?.length && <div className="empty">Berita belum tersedia</div>}
              {data.berita?.slice(0, jumlah).map(n => (
                <a className="card sh-berita" key={n.url} href={n.url} target="_blank" rel="noopener noreferrer">
                  <small>{n.sumber} · {sejak(n.waktu)}</small><b>{n.judul}</b>
                </a>
              ))}
            </>
          ) : (
            <>
              <div style={{ marginTop: 10 }}><Segmen pilihan={PERIODE} aktif={periode} pilih={p => { setPeriode(p); setJumlah(20); }} /></div>
              {histMuat ? <div className="empty">Memuat data…</div>
                : histGagal || !hist ? <div className="empty">Data tidak tersedia</div>
                : <Tabel baris={baris.slice(0, jumlah)} idx />}
            </>
          )}
          {jumlah < (tab === 'Berita' ? data.berita?.length || 0 : baris.length) && (
            <button className="sh-lebih" onClick={() => setJumlah(jumlah + (tab === 'Berita' ? 5 : 20))}>Tampilkan lebih</button>
          )}
        </>
      )}
    </>
  );
}
