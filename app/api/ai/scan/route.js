import { jsonTolakAuth, sudahUnlock } from "@/lib/ai-auth";
import { GATEWAY_CHAT_URL, OPENROUTER_CHAT_URL, getSemuaModel } from "@/lib/ai-models";
import { GET as historis } from "@/app/api/historical/route";
import { scan } from "@/lib/scan-ai";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const balas = (j, status = 200) => Response.json(j, { status, headers: { "Cache-Control": "no-store" } });
const kunci = m => m.provider === "openrouter" ? process.env.OPENROUTER_API_KEY : process.env.AI_GATEWAY_API_KEY;

async function bacaGambar(image, pilihan) {
  const vision = (await getSemuaModel()).filter(m => m.vision && kunci(m));
  const m = vision.find(x => x.id === pilihan) || vision[0];
  if (!m) return { error: "Tidak ada model vision yang aktif." };
  try {
    const r = await fetch(m.provider === "openrouter" ? OPENROUTER_CHAT_URL : GATEWAY_CHAT_URL, {
      method: "POST", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + kunci(m) },
      body: JSON.stringify({ model: m.id, messages: [{ role: "user", content: [
        { type: "text", text: "Baca screenshot chart saham ini. Jawab singkat dalam bahasa Indonesia: pola, tren, zona support/resistance. Sebut angka hanya jika terbaca jelas di gambar. Jangan beri ajakan jual/beli." },
        { type: "image_url", image_url: { url: image } }] }] }),
    });
    if (!r.ok) return { error: "Model vision membalas error " + r.status + "." };
    const teks = (await r.json())?.choices?.[0]?.message?.content;
    return teks ? { teks, model: m.nama } : { error: "Jawaban model vision kosong." };
  } catch { return { error: "Gagal menghubungi model vision." }; }
}

export async function POST(req) {
  if (process.env.NEXT_PUBLIC_AI_PANEL !== "1") return balas({ error: "Tidak ditemukan." }, 404);
  if (!sudahUnlock(req)) return jsonTolakAuth();
  const b = await req.json().catch(() => null);
  const ticker = String(b?.ticker || "").toUpperCase();
  const image = typeof b?.image === "string" && b.image.startsWith("data:image/") && b.image.length < 4e6 ? b.image : null;
  if (!/^[A-Z0-9]{4,6}$/.test(ticker) && !image) return balas({ error: "Kirim ticker atau screenshot." }, 400);
  const out = { ticker: ticker || null };
  if (ticker) {
    try {
      const j = await (await historis(new Request("http://lokal/api/historical?ticker=" + ticker))).json();
      out.data = j.ok ? scan(j.historis) : { error: process.env.API_CO_ID_KEY ? "Data historis gagal diambil." : "API_CO_ID_KEY kosong di server." };
    } catch { out.data = { error: "Data historis gagal diambil." }; }
  }
  if (image) out.gambar = await bacaGambar(image, b?.model);
  return balas(out);
}
