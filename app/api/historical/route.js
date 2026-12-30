export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const TTL = 10 * 60 * 1000;
const cache = new Map();
const berjalan = new Map();

const TAK_TERSEDIA = { ok: false, error: 'Data tidak tersedia' };

const tanggalWIB = ms => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(ms);

function tigaTahunLalu(hariIni) {
  const d = new Date(`${hariIni}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 3);
  return d.toISOString().slice(0, 10);
}

const bil = n => (n == null || n === '' ? null : (Number.isFinite(Number(n)) ? Number(n) : null));
const ambilBil = (o, ...keys) => {
  for (const k of keys) if (o && o[k] != null && o[k] !== '') return bil(o[k]);
  return null;
};

function petakan(baris) {
  if (!Array.isArray(baris)) return null;
  const bersih = baris
    .map(b => ({
      date: typeof b.date === 'string' ? b.date.slice(0, 10) : null,
      open: bil(b.open),
      high: bil(b.high),
      low: bil(b.low),
      close: bil(b.close),
      volume: bil(b.volume),
      value: bil(b.value),
      frequency: bil(b.frequency),
      foreign_buy: ambilBil(b, 'foreign_buy', 'foreignBuy', 'fbuy', 'f_buy', 'buy_foreign', 'foreignBuyVolume'),
      foreign_sell: ambilBil(b, 'foreign_sell', 'foreignSell', 'fsell', 'f_sell', 'sell_foreign', 'foreignSellVolume'),
      foreign_net: ambilBil(b, 'foreign_net', 'foreignNet', 'fnet', 'net_foreign')
    }))
    .filter(b => /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') && b.close != null && b.close > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  return bersih.length ? bersih : null;
}

async function ambil(ticker, key) {
  const hariIni = tanggalWIB(Date.now());
  const url = new URL(`https://use.api.co.id/idx/v2/chart/daily/${encodeURIComponent(ticker)}`);
  url.searchParams.set('timeframe', '1d');
  url.searchParams.set('order', 'desc');
  url.searchParams.set('from', tigaTahunLalu(hariIni));
  url.searchParams.set('to', hariIni);
  const res = await fetch(url, {
    headers: { 'x-api-co-id': key, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000)
  });
  console.log(`[historical] ${ticker} status=${res.status}`);
  if (!res.ok) {
    const pesan = await res.json().catch(() => ({}));
    const aman = typeof pesan.message === 'string' && !pesan.message.includes(key) ? pesan.message : 'tanpa pesan';
    console.warn(`[historical] ${ticker} gagal HTTP ${res.status}: ${aman}`);
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const baris = petakan(json?.data?.data);
  if (!baris) throw new Error('balasan kosong');
  return baris;
}

function historical(ticker, key) {
  const lama = cache.get(ticker);
  if (lama && Date.now() < lama.sampai) return Promise.resolve(lama.baris);
  if (berjalan.has(ticker)) return berjalan.get(ticker);
  const janji = ambil(ticker, key)
    .then(baris => {
      cache.set(ticker, { sampai: Date.now() + TTL, baris });
      return baris;
    })
    .catch(e => {
      console.warn(`[historical] ${ticker} gagal: ${e.message}`);
      cache.set(ticker, { sampai: Date.now() + TTL, baris: null });
      return null;
    })
    .finally(() => berjalan.delete(ticker));
  berjalan.set(ticker, janji);
  return janji;
}

export async function GET(req) {
  const ticker = String(new URL(req.url).searchParams.get('ticker') || '').toUpperCase();
  if (!/^[A-Z0-9]{4,6}$/.test(ticker)) {
    return Response.json({ ok: false, error: 'Ticker tidak valid' }, { status: 400 });
  }
  const key = process.env.API_CO_ID_KEY;
  if (!key) return Response.json(TAK_TERSEDIA, { status: 503 });

  const historis = await historical(ticker, key);
  if (!historis) return Response.json(TAK_TERSEDIA, { status: 503 });
  return Response.json(
    { ok: true, ticker, sumber: 'API.co.id', historis },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
