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
const simpananIdx = new Map(); // ticker -> { sampai, status, baris }
const berjalanIdx = new Map(); // ticker -> Promise, biar tidak nembak dobel

// Jalur dijalankan paralel, yang pertama lolos yang dipakai.
// Proxy hanya menerima URL publik IDX, tanpa header tambahan.
const JALUR = [
  ['relay', u => `https://idx-relay-ffda.syafrildrive.workers.dev/?code=${new URL(u).searchParams.get('code')}`, {}],
  ['ok', u => u, IDX_HEADERS],
  ['ok-proxy:codetabs', u => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`],
  ['ok-proxy:allorigins', u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`],
  ['ok-proxy:corsproxy', u => `https://corsproxy.io/?url=${encodeURIComponent(u)}`]
];
const tick = h => (h < 200 ? 1 : h < 500 ? 2 : h < 2000 ? 5 : h < 5000 ? 10 : 25);

async function cobaJalur(ticker, urlIdx, yahoo, [status, bungkus, headers]) {
  const res = await fetch(bungkus(urlIdx), { headers, cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (res.status !== 200) throw new Error(`${status} HTTP ${res.status}`);
  const baris = ((await res.json()).replies || [])
    .filter(x => /^\d{4}-\d{2}-\d{2}/.test(x.Date) && x.Close > 0)
    .map(x => ({ tanggal: x.Date.slice(0, 10), open: x.OpenPrice || null, high: x.High || x.Close, low: x.Low || x.Close, close: x.Close, prev: x.Previous || null, volume: x.Volume, value: x.Value, freq: x.Frequency, fb: x.ForeignBuy, fs: x.ForeignSell }))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  if (!baris.length) throw new Error(`${status} balasan kosong`);
  // Cocokkan baris terbaru dengan close Yahoo pada tanggal yang sama (toleransi 1 tick).
  const acuan = bacaCandle(await yahoo).findLast(c => c.tanggal === baris[0].tanggal)?.close;
  if (acuan != null && Math.abs(baris[0].close - Math.round(acuan)) > tick(acuan)) throw new Error(`${status} close ${baris[0].tanggal} tidak cocok dengan Yahoo`);
  return { status, baris };
}


async function dariFile(ticker, yahoo) {
  const fs = await import('fs/promises');
  const path = await import('path');
  const teks = await fs.readFile(path.join(process.cwd(), 'public', 'historical', ticker + '.json'), 'utf8');
  const j = JSON.parse(teks);
  const isi = Array.isArray(j) ? j : (j.replies || j.baris || []);
  const baris = isi
    // Baris array: [tanggal, open, high, low, close, selisih, volume, value, freq, fb, fs].
    // Kolom ke-6 itu selisih harga, jadi prev = close - selisih.
    .map(x => Array.isArray(x) ? { tanggal: x[0], open: x[1], high: x[2] || x[4], low: x[3] || x[4], close: x[4], prev: x[4] - x[5] || null, volume: x[6], value: x[7], freq: x[8], fb: x[9], fs: x[10] } : x)
    .filter(x => x && (x.tanggal || (/^\d{4}-\d{2}-\d{2}/.test(x.Date || '') && x.Close > 0)))
    .map(x => x.tanggal ? { ...x, open: x.open || null } : ({
      tanggal: x.Date.slice(0, 10), open: x.OpenPrice || null,
      high: x.High || x.Close, low: x.Low || x.Close, close: x.Close,
      prev: x.Previous || null, volume: x.Volume, value: x.Value,
      freq: x.Frequency, fb: x.ForeignBuy, fs: x.ForeignSell }))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  if (!baris.length) throw new Error('file kosong');
  const acuan = bacaCandle(await yahoo).findLast(c => c.tanggal === baris[0].tanggal)?.close;
  if (acuan != null && Math.abs(baris[0].close - Math.round(acuan)) > tick(acuan))
    throw new Error('close file tidak cocok dengan Yahoo');
  return { status: 'file IDX', baris };
}

function historisIdx(ticker, yahoo) {
  const lama = simpananIdx.get(ticker);
  if (lama && Date.now() < lama.sampai) return Promise.resolve({ status: lama.status, baris: lama.baris });
  if (berjalanIdx.has(ticker)) return berjalanIdx.get(ticker);
  const urlIdx = `https://www.idx.co.id/primary/ListedCompany/GetTradingInfoSS?code=${ticker}&length=365`;
  const janji = dariFile(ticker, yahoo).catch(() => Promise.any(JALUR.map(j => cobaJalur(ticker, urlIdx, yahoo, j))))
    .then(hasil => {
      simpananIdx.set(ticker, { sampai: Date.now() + 30 * 60 * 1000, ...hasil });
      return hasil;
    })
    .catch(e => {
      const alasan = (e.errors || [e]).map(x => x.message).join(' | ');
      console.warn(`IDX ${ticker} semua jalur gagal: ${alasan}`);
      // Kegagalan ikut di-cache 10 menit, biar buka ulang tidak nembak lagi.
      simpananIdx.set(ticker, { sampai: Date.now() + 10 * 60 * 1000, status: alasan, baris: null });
      return { status: alasan, baris: null };
    })
    .finally(() => berjalanIdx.delete(ticker));
  berjalanIdx.set(ticker, janji);
  return janji;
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

export async function GET(req, { params }) {
  const ticker = String(params.ticker).toUpperCase();
  if (!/^[A-Z]{4}$/.test(ticker)) return Response.json({ ok: false }, { status: 404 });
  const ambil = (range, interval) => yahooChart(`${ticker}.JK`, `range=${range}&interval=${interval}`);
  const setahunJanji = ambil('1y', '1d');

  // Mode khusus historical: page bisa minta ini di belakang sesudah tampil.
  if (new URL(req.url).searchParams.get('historis') === 'idx') {
    const idx = await historisIdx(ticker, setahunJanji);
    return Response.json(
      { ok: true, sumberHistoris: idx.baris ? 'IDX' : 'Yahoo', statusIdx: idx.status, historis: idx.baris },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const [hasil, setahun, news, idx] = await Promise.all([
    Promise.all(Object.values(FRAME).map(f => ambil(...f))),
    setahunJanji,
    berita(ticker),
    // IDX dikasih 1,2 detik saja. Lewat itu halaman tampil pakai Yahoo,
    // fetch IDX lanjut di belakang dan hasilnya masuk cache buat bukaan berikutnya.
    Promise.race([
      historisIdx(ticker, setahunJanji),
      new Promise(r => setTimeout(() => r({ status: 'menunggu', baris: null }), 8000))
    ])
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
