'use client';

import { useEffect, useState } from 'react';

export default function ChartPage() {
  const [bawah, setBawah] = useState(76);

  useEffect(() => {
    // tinggi iframe berhenti tepat di atas navigasi bawah
    const ukur = () => {
      const t = document.querySelector('.toolbar');
      if (t) setBawah(Math.round(window.innerHeight - t.getBoundingClientRect().top));
    };
    ukur();
    window.addEventListener('resize', ukur);
    // panel AI yang sudah ada masih membaca kunci lama: salin saat iframe mengganti ticker
    const salin = () => {
      try {
        const t = localStorage.getItem('sw_active_ticker');
        if (t) localStorage.setItem('sw-ticker-aktif', t);
      } catch {}
    };
    salin();
    window.addEventListener('storage', salin);
    return () => {
      window.removeEventListener('resize', ukur);
      window.removeEventListener('storage', salin);
    };
  }, []);

  return (
    <iframe
      src="/tes-gambar.html"
      title="Grafik StockWhisper"
      allow="clipboard-write; web-share"
      style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: `calc(100dvh - ${bawah}px)`, border: 0, zIndex: 5 }}
    />
  );
}
