'use client';

import { useState } from 'react';

const COLORS = ['#2962ff', '#f7931a', '#00897b', '#7e57c2', '#c2185b', '#455a64'];

// Badge buatan sendiri untuk indeks, dipakai kalau logonya tidak ada: [teks, warna awal, warna akhir, ukuran huruf]
const INDEKS = {
  IHSG: ['IHSG', '#1d4ed8', '#dc2626', 9],
  LQ45: ['LQ45', '#1d4ed8', '#0891b2', 9],
  KOMPAS100: ['K100', '#ea580c', '#dc2626', 9]
};

function BadgeIndeks({ kode, ukuran }) {
  const [teks, dari, ke, huruf] = INDEKS[kode];
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 28 28" role="img" aria-label={kode} style={{ flex: 'none' }}>
      <linearGradient id={`badge-${kode}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={dari} />
        <stop offset="1" stopColor={ke} />
      </linearGradient>
      <circle cx="14" cy="14" r="14" fill={`url(#badge-${kode})`} />
      {/* textLength mengunci lebar teks supaya tidak keluar lingkaran di font apa pun */}
      <text x="14" y="14" textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={huruf} fontWeight="800" textLength="21" lengthAdjust="spacingAndGlyphs">{teks}</text>
    </svg>
  );
}

export default function LogoEmiten({ ticker, ukuran = 40 }) {
  const [gagal, setGagal] = useState(null); // ticker yang logonya gagal dimuat
  const size = { width: ukuran, height: ukuran };

  if (gagal === ticker) {
    if (INDEKS[ticker]) return <BadgeIndeks kode={ticker} ukuran={ukuran} />;
    return (
      <span className="avatar" style={{ ...size, background: COLORS[(ticker.charCodeAt(1) + ticker.charCodeAt(3)) % COLORS.length] }}>
        {ticker.slice(0, 2)}
      </span>
    );
  }

  return (
    <span className="avatar" style={{ ...size, background: '#fff', overflow: 'hidden' }}>
      <img
        key={ticker}
        src={`https://assets.stockbit.com/logos/companies/${ticker}.png`}
        alt=""
        loading="lazy"
        // Menangkap gambar yang sudah gagal sebelum React sempat memasang onError.
        ref={img => { if (img?.complete && img.getAttribute('src') && !img.naturalWidth) setGagal(ticker); }}
        onError={() => setGagal(ticker)}
        // Padding dihitung dalam px: persen akan mengacu ke lebar induk, bukan lingkaran.
        style={{ width: '100%', height: '100%', objectFit: 'contain', padding: Math.round(ukuran * 0.18) }}
      />
    </span>
  );
}
