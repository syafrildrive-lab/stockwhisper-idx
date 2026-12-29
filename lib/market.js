// Pengambil data bersama. Semua halaman dan screener memakai dataset dari sini.
const UA = { 'User-Agent': 'Mozilla/5.0' };
const YAHOO_HOSTS = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
const TTL = 5 * 60 * 1000;
const TTL_GAGAL = 30 * 1000; // hasil tidak lengkap cepat dicoba lagi
const PARALEL = 20;

const angka = n => typeof n === 'number' && Number.isFinite(n);

export async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { ...UA, ...opts.headers }, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

export async function fetchTradingView() {
  const json = await fetchJSON('https://scanner.tradingview.com/indonesia/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      columns: ['name', 'close', 'change', 'volume', 'relative_volume_10d_calc', 'Value.Traded'],
      filter: [
        { left: 'relative_volume_10d_calc', operation: 'greater', right: 1.2 },
        { left: 'Value.Traded', operation: 'greater', right: 500000000 },
        { left: 'type', operation: 'equal', right: 'stock' }
      ],
      sort: { sortBy: 'relative_volume_10d_calc', sortOrder: 'desc' },
      range: [0, 300]
    })
  });
  return (json.data || []).map(({ d }) => ({
    ticker: String(d[0]).split(':').pop(),
    harga: d[1],
    persen: d[2],
    nilai: d[5]
  }));
}

// Dipakai Radar dan halaman detail supaya harganya dihitung dengan cara yang sama.
export function bacaCandle(r) {
  const q = r?.indicators?.quote?.[0] || {};
  const offset = r?.meta?.gmtoffset ?? 25200;
  const tgl = t => new Date((t + offset) * 1000).toISOString().slice(0, 10);
  const { regularMarketPrice, regularMarketTime } = r?.meta || {};
  const hariTerakhir = angka(regularMarketTime) ? tgl(regularMarketTime) : null;
  const waktu = r?.timestamp || [];
  const out = [];
  waktu.forEach((t, i) => {
    const tanggal = tgl(t);
    let close = q.close?.[i];
    // Bar terakhir bisa datang dengan close null padahal ada volume; harganya ada di meta.
    if (!angka(close) && i === waktu.length - 1 && tanggal === hariTerakhir && q.volume?.[i] > 0 && out.at(-1)?.tanggal !== tanggal) close = regularMarketPrice;
    if (angka(close)) out.push({ t, tanggal, open: q.open?.[i], high: q.high?.[i], low: q.low?.[i], close, volume: q.volume?.[i] || 0 });
  });
  return out;
}

// Coba query1, kalau gagal query2.
export async function yahooChart(symbol, query) {
  for (const host of YAHOO_HOSTS) {
    try {
      const json = await fetchJSON(`https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?${query}`);
      const result = json.chart?.result?.[0];
      if (result) return result;
    } catch (e) {}
  }
  return null;
}

export async function fetchYahoo(ticker) {
  const r = await yahooChart(`${ticker}.JK`, 'range=3mo&interval=1d');
  if (!r) return null;
  // Dikunci per tanggal: Yahoo kadang mengirim bar hari ini dua kali.
  const perHari = new Map();
  for (const c of bacaCandle(r)) if (c.volume > 0) perHari.set(c.tanggal, { close: c.close, volume: c.volume });
  if (!perHari.size) return null;
  return { tanggal: [...perHari.keys()].pop(), history: [...perHari.values()] };
}

async function fetchIndex(symbol) {
  const r = await yahooChart(symbol, 'range=1d&interval=5m');
  const harga = r?.meta?.regularMarketPrice;
  const prev = r?.meta?.previousClose ?? r?.meta?.chartPreviousClose;
  if (!angka(harga) || !angka(prev) || !prev) return { harga: null, persen: null, sparkline: [] };
  return {
    harga,
    persen: ((harga - prev) / prev) * 100,
    sparkline: (r.indicators?.quote?.[0]?.close || []).filter(angka)
  };
}

export async function getIndices() {
  const [ihsg, lq45] = await Promise.all([fetchIndex('^JKSE'), fetchIndex('^JKLQ45')]);
  return { ihsg, lq45 };
}

async function paralel(items, batas, fn) {
  const out = new Array(items.length);
  let next = 0;
  const pekerja = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(batas, items.length) }, pekerja));
  return out;
}

async function muat() {
  const [indices, kandidat] = await Promise.all([
    getIndices(),
    fetchTradingView().catch(() => [])
  ]);
  const hasil = await paralel(kandidat, PARALEL, async k => {
    const y = await fetchYahoo(k.ticker);
    return y && { ...k, ...y };
  });
  const ada = hasil.filter(Boolean);
  // Buang saham yang data Yahoo-nya tertinggal, supaya "hari ini" tidak berarti hari lain.
  const terbaru = ada.reduce((max, s) => (s.tanggal > max ? s.tanggal : max), '');
  const stocks = ada
    .filter(s => s.tanggal === terbaru)
    .map(({ tanggal, ...s }) => s);
  return { waktu: new Date().toISOString(), indices, stocks };
}

let cache = null; // { sampai, janji }

export function getMarketData() {
  if (cache && Date.now() < cache.sampai) return cache.janji;
  const entri = { sampai: Infinity }; // permintaan bersamaan menunggu pengambilan yang sama
  entri.janji = muat().then(data => {
    const lengkap = data.stocks.length && data.indices.ihsg.harga != null && data.indices.lq45.harga != null;
    entri.sampai = Date.now() + (lengkap ? TTL : TTL_GAGAL);
    return data;
  }, err => {
    cache = null;
    throw err;
  });
  cache = entri;
  return entri.janji;
}
