import { getMarketData } from '../../../lib/market';
import { volumeSpike } from '../../../lib/screeners';
import { enrichBandar } from '../../../lib/bandar';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const kosong = () => ({ harga: null, persen: null, sparkline: [] });

export async function GET() {
  let body;
  try {
    const { waktu, indices, stocks } = await getMarketData();
    const hasil = { volumeSpike: volumeSpike(stocks) };
    await enrichBandar([...new Set(Object.values(hasil).flat().map(s => s.ticker))]);
    body = { waktu, indices, ...hasil };
  } catch (e) {
    console.error(e);
    body = { waktu: new Date().toISOString(), indices: { ihsg: kosong(), lq45: kosong() }, volumeSpike: [] };
  }
  // Kegagalan total tidak disimpan di CDN, supaya tidak tertahan 5 menit.
  const gagal = !body.volumeSpike.length && body.indices.ihsg.harga == null && body.indices.lq45.harga == null;
  return Response.json(body, {
    headers: { 'Cache-Control': gagal ? 'no-store' : 'public, s-maxage=300, stale-while-revalidate=600' }
  });
}
