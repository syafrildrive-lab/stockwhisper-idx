import { bacaCandle, yahooChart, fetchJSON } from '../../../../lib/market';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const FRAME = { '1D': ['1d', '5m'], '5D': ['5d', '15m'], '1M': ['1mo', '1d'], '3M': ['3mo', '1d'], YTD: ['ytd', '1d'], '1Y': ['1y', '1wk'], '5Y': ['5y', '1mo'] };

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
  const [hasil, setahun, news] = await Promise.all([
    Promise.all(Object.values(FRAME).map(f => ambil(...f))),
    ambil('1y', '1d'),
    berita(ticker)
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
    historis: historis.map((c, i) => [c.tanggal, c.open, c.high, c.low, c.close, Math.floor(c.volume / 100), i ? ((c.close - historis[i - 1].close) / historis[i - 1].close) * 100 : null]).reverse(),
    berita: news
  };
  const lengkap = setahun && news && hasil.every(Boolean);
  return Response.json(body, { headers: { 'Cache-Control': lengkap ? 'public, s-maxage=300, stale-while-revalidate=600' : 'public, s-maxage=30' } });
}
