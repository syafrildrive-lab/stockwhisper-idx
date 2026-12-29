import { bacaCandle, yahooChart, fetchJSON } from '../../../../lib/market';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const FRAME = { '1D': ['1d', '5m'], '5D': ['5d', '15m'], '1M': ['1mo', '1d'], '3M': ['3mo', '1d'], YTD: ['ytd', '1d'], '1Y': ['1y', '1wk'], '5Y': ['5y', '1mo'] };

// Header browser wajib; tanpa ini IDX membalas 403.
const IDX_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json',
  Referer: 'https://www.idx.co.id/',
  'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"'
};
const simpananIdx = new Map(); // ticker -> { sampai, baris }

// Jalur dicoba berurutan. Proxy hanya menerima URL publik IDX, tanpa header tambahan.
const JALUR = [
  ['ok', u => u, IDX_HEADERS],
  ['ok-proxy:codetabs', u => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`],
  ['ok-proxy:allorigins', u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`],
  ['ok-proxy:corsproxy', u => `https://corsproxy.io/?url=${encodeURIComponent(u)}`]
];
const tick = h => (h < 200 ? 1 : h < 500 ? 2 : h < 2000 ? 5 : h < 5000 ? 10 : 25);

async function historisIdx(ticker, yahoo) {
  const lama = simpananIdx.get(ticker);
  if (lama && Date.now() < lama.sampai) return { status: lama.status, baris: lama.baris };
  const urlIdx = `https://www.idx.co.id/primary/ListedCompany/GetTradingInfoSS?code=${ticker}&length=365`;
  let alasan;
  for (const [status, bungkus, headers] of JALUR) {
    try {
      const res = await fetch(bungkus(urlIdx), { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      const baris = ((await res.json()).replies || [])
        .filter(x => /^\d{4}-\d{2}-\d{2}/.test(x.Date) && x.Close > 0)
        .map(x => ({ tanggal: x.Date.slice(0, 10), open: x.OpenPrice || null, high: x.High || x.Close, low: x.Low || x.Close, close: x.Close, prev: x.Previous || null, volume: x.Volume, value: x.Value, freq: x.Frequency, fb: x.ForeignBuy, fs: x.ForeignSell }))
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      if (!baris.length) throw new Error('balasan kosong');
      // Cocokkan baris terbaru dengan close Yahoo pada tanggal yang sama (toleransi 1 tick).
      const acuan = bacaCandle(await yahoo).findLast(c => c.tanggal === baris[0].tanggal)?.close;
      if (acuan != null && Math.abs(baris[0].close - Math.round(acuan)) > tick(acuan)) throw new Error(`close ${baris[0].tanggal} tidak cocok dengan Yahoo`);
      simpananIdx.set(ticker, { sampai: Date.now() + 30 * 60 * 1000, status, baris });
      return { status, baris };
    } catch (e) {
      alasan = e.message;
      console.warn(`IDX ${ticker} [${status}] gagal: ${alasan}`);
    }
  }
  return { status: alasan, baris: null };
}

async function berita(ticker) {
  for (const host of ['query1', 'query2']) {
    try {
      const j = await fetchJSON(`https://${host}.finance.yahoo.com/v1/finance/search?q=${ticker}.JK&newsCount=30&quotesCount=0`);
      // Hanya berita yang memang menyebut emiten ini.
      return (j.news || [])
        .filter(n => n.relatedTickers?.includes(`${ticker}.JK`) || new RegExp(`\\b${ticker}\\b`).test(n.title))
        .map(n => ({ sumber: n.publisher, waktu: n.providerPublishTime, judul: n.title, url: n.link }))
        .sort((a, b) => b.waktu - a.waktu);
    } catch (e) {}
  }
  return null;
}

export async function GET(_, { params }) {
  const ticker = String(params.ticker).toUpperCase();
  if (!/^[A-Z]{4}$/.test(ticker)) return Response.json({ ok: false }, { status: 404 });
  const ambil = (range, interval) => yahooChart(`${ticker}.JK`, `range=${range}&interval=${interval}`);
  const setahunJanji = ambil('1y', '1d');
  const [hasil, setahun, news, idx] = await Promise.all([
    Promise.all(Object.values(FRAME).map(f => ambil(...f))),
    setahunJanji,
    berita(ticker),
    historisIdx(ticker, setahunJanji)
  ]);
  const r = hasil[3]; // 3mo harian: sumber yang sama dengan Radar
  const harian = bacaCandle(r).filter(c => c.volume > 0);
  if (harian.length < 2) return Response.json({ ok: false }, { headers: { 'Cache-Control': 'no-store' } });

  const [lalu, kini] = harian.slice(-2);
  const intra = bacaCandle(hasil[0]).filter(c => c.tanggal === kini.tanggal);
  const historis = [...new Map(bacaCandle(setahun).filter(c => c.volume > 0).map(c => [c.tanggal, c])).values()];
  const body = {
    ok: true,
    nama: r.meta.longName || r.meta.shortName || ticker,
    harga: Math.round(kini.close),
    prev: Math.round(lalu.close),
    persen: ((kini.close - lalu.close) / lalu.close) * 100,
    statistik: {
      buka: kini.open ?? intra[0]?.open ?? null,
      tinggi: kini.high ?? r.meta.regularMarketDayHigh ?? null,
      rendah: kini.low ?? r.meta.regularMarketDayLow ?? null,
      lot: Math.floor(kini.volume / 100),
      // Yahoo tidak mengirim nilai transaksi: diperkirakan dari bar 5 menit.
      nilai: intra.reduce((n, c) => n + c.volume * (((c.high ?? c.close) + (c.low ?? c.close) + c.close) / 3), 0) || null
    },
    chart: Object.fromEntries(Object.keys(FRAME).map((k, i) => [k, bacaCandle(hasil[i]).map(c => [c.t, c.close])])),
    sumberHistoris: idx.baris ? 'IDX' : 'Yahoo',
    statusIdx: idx.status,
    // Cadangan Yahoo: Value diperkirakan, data transaksi asing dan frekuensi tidak ada.
    historis: idx.baris || historis.map((c, i) => {
      const high = c.high ?? c.close, low = c.low ?? c.close;
      return { tanggal: c.tanggal, open: c.open ?? null, high, low, close: c.close, prev: historis[i - 1]?.close ?? null, volume: c.volume, value: c.volume * Math.round((high + low + c.close) / 3), freq: null, fb: null, fs: null };
    }).reverse(),
    berita: news
  };
  const lengkap = setahun && news && hasil.every(Boolean);
  return Response.json(body, { headers: { 'Cache-Control': lengkap ? 'public, s-maxage=300, stale-while-revalidate=600' : 'public, s-maxage=30' } });
}
