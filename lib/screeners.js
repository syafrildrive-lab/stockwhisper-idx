// Fungsi aturan murni: menerima dataset dari lib/market.js, tidak mengambil data apa pun.
// Screener baru cukup ditambahkan di sini sebagai fungsi.

export function volumeSpike(data) {
  return data
    .flatMap(({ ticker, nilai, history }) => {
      if (history.length < 2) return [];
      const [kemarin, hariIni] = history.slice(-2);
      const vs = hariIni.volume / kemarin.volume;
      if (!(vs >= 3)) return [];
      return [{
        ticker,
        harga: Math.round(hariIni.close),
        persen: ((hariIni.close - kemarin.close) / kemarin.close) * 100,
        vs,
        lot: Math.floor(hariIni.volume / 100),
        nilai
      }];
    })
    .sort((a, b) => (b.persen >= 0) - (a.persen >= 0) || b.vs - a.vs)
    .slice(0, 30);
}
