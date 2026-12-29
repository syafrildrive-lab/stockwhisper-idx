'use client';

import { useState } from 'react';

const COLORS = ['#2962ff', '#f7931a', '#00897b', '#7e57c2', '#c2185b', '#455a64'];

export default function LogoEmiten({ ticker, ukuran = 40 }) {
  const [gagal, setGagal] = useState(null); // ticker yang logonya gagal dimuat
  const size = { width: ukuran, height: ukuran };

  if (gagal === ticker) {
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
