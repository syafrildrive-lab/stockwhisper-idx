"use client";
import { useEffect, useRef, useState } from "react";
import { buatAlur, panggilChart, ringkas } from "./chartTool";
import { usePathname } from "next/navigation";
import useAi from "./useAi";

const HALAMAN = {
  "/": ["Beranda", ["Gimana kondisi IHSG dibaca?", "Sektor apa yang perlu dipantau?", "Cara baca volume spike?", "Apa yang dicek sebelum market buka?"]],
  "/chart": ["Chart", ["Pola apa yang lagi terbentuk?", "Zona support/resistance terdekat?", "Skenario naik/turunnya?", "Di harga berapa skenario batal?"]],
  "/radar": ["Radar", ["Cara pilih saham dari radar?", "Apa arti volume spike?", "Bedakan breakout asli dan palsu?", "Risiko saham tidur yang bangun?"]],
  "/watchlist": ["Watchlist", ["Cara susun prioritas watchlist?", "Kapan saham dikeluarkan dari watchlist?", "Checklist sebelum entry?", "Cara atur risiko per saham?"]],
  "/saham": ["Arus asing", ["Arus asing lagi masuk atau keluar?", "Apa arti net lot asing ini?", "Volume spike artinya apa?", "Zona support/resistance terdekat?"]],
};
const FOOTER = "Bukan ajakan jual/beli, Cuma kasih kompas, kamu yang tentukan arahnya. DYOR!";
const angka = v => v == null ? "data tidak tersedia" : v.toLocaleString("id-ID");
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// kecilkan screenshot sebelum dikirim
function keBase64(file, selesai) {
  const img = new Image();
  img.onload = () => {
    const s = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * s; c.height = img.height * s;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    selesai(c.toDataURL("image/jpeg", 0.82)); URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
}

function Kartu({ k }) {
  const d = k.data, g = k.gambar;
  const B = ({ j, children }) => <div className="swp-b"><b>{j}</b>{children}</div>;
  return <div className="swp-kartu">
    <b>Scan {k.ticker || "screenshot"}{d?.tanggal ? " · " + d.tanggal : ""}</b>
    {d?.error && <B j="Data historis">{d.error}</B>}
    {d && !d.error && <>
      <B j="Regime">{d.regime} (harga {angka(d.harga)})</B>
      <B j="Verdict arus asing">{d.barang.verdict || "data tidak tersedia"}<br />Net lot asing: {angka(d.barang.netAsing)} · 5 hari: {angka(d.barang.net5)}<br />Volume vs median 20 hari: {d.barang.spike == null ? "data tidak tersedia" : d.barang.spike + "x"}<br />Sisa lot: data tidak tersedia</B>
      <B j="Pola">{d.pola.length ? d.pola.map(p => <div key={p.nama}>{p.nama} · {p.arah} · candle {p.candle}</div>) : "Tidak ada pola di 3 candle terakhir."}</B>
      <B j="Probabilitas historis (persen harga naik)">{d.pola.length ? d.pola.map(p => <div key={p.nama}>{p.nama}: {p.peluang.map(x => `${x.hari}h ${x.naik == null ? "sampel kurang" : x.naik + "%"} (n=${x.sampel})`).join(" · ")}</div>) : "Tidak ada pola untuk dihitung."}</B>
      <B j="Zona">Support {angka(d.zona.support)} · Resistance {angka(d.zona.resistance)}<br />MA20 {angka(d.zona.ma20)} · MA50 {angka(d.zona.ma50)}</B>
      <B j="Skenario">{d.skenario.naik ? `Naik kalau tembus ${angka(d.skenario.naik.tembus)}, target ${angka(d.skenario.naik.target)}` : "Tidak ada resistance di data."}<br />{d.skenario.turun ? `Turun kalau jebol ${angka(d.skenario.turun.jebol)}, target ${angka(d.skenario.turun.target)}` : "Tidak ada support di data."}</B>
      <B j="Invalidasi">{d.invalidasi ? `${d.invalidasi.pola} batal kalau harga ${d.invalidasi.sisi} ${angka(d.invalidasi.harga)}` : "Tidak ada pola berarah."}</B>
    </>}
    {g && <B j={"Bacaan AI dari gambar" + (g.model ? " · " + g.model : "")}>{g.error || g.teks}</B>}
    <small>{FOOTER}</small>
  </div>;
}

const tebal = t => t.split(/\*\*([^*\n]+?)\*\*/).map((x, i) => i % 2 ? <strong key={i}>{x}</strong> : x);
const Tanda = ({ ok }) => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={ok ? "M4 12l5 5L20 6" : "M6 6l12 12M18 6L6 18"} /></svg>;

export default function AiPanel(props) {
  return process.env.NEXT_PUBLIC_AI_PANEL === "1" ? <Panel {...props} /> : null;
}

function Panel({ tutup }) {
  const path = usePathname() || "/";
  const ai = useAi();
  const [konteks, chips] = HALAMAN[path.startsWith("/saham/") ? "/saham" : path] || HALAMAN["/"];
  const ticker = path.startsWith("/saham/") ? path.split("/")[2].toUpperCase() : path === "/chart" ? (() => { try { return localStorage.getItem("sw-ticker-aktif"); } catch { return null; } })() : null;
  const [urut, setUrut] = useState(0);
  const [gambar, setGambar] = useState("");
  const [riwayat, setRiwayat] = useState(() => baca("sw-ai-riwayat", []));
  const [id, setId] = useState(() => Date.now());
  const [lihat, setLihat] = useState(false);
  const [kartu, setKartu] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [gagal, setGagal] = useState("");
  const [langkah, setLangkah] = useState("");
  const ringkasan = useRef(null);
  useEffect(() => { if (path === "/chart") panggilChart("getState").then(s => { ringkasan.current = ringkas(s); }).catch(() => {}); }, [path]);
  useEffect(() => { if (!ai.loading) setLangkah(""); }, [ai.loading]);

  useEffect(() => { const t = setInterval(() => setUrut(u => u + 1), 3500); return () => clearInterval(t); }, []);
  useEffect(() => { const m = baca("sw-ai-model", ""); if (ai.models.some(x => x.id === m)) ai.setModel(m); }, [ai.models]);
  useEffect(() => {
    if (!ai.pesan.length) return;
    setRiwayat(r => { const baru = [{ id, judul: ai.pesan[0].content.slice(0, 60), pesan: ai.pesan }, ...r.filter(x => x.id !== id)].slice(0, 20); simpan("sw-ai-riwayat", baru); return baru; });
  }, [ai.pesan]);

  const konteksTeks = t => ticker ? `[${konteks}, saham ${ticker}] ${t}` : t;
  function kirim(t) {
    if (!t.trim() || ai.loading) return;
    ai.kirim(null, konteksTeks(t), gambar, path === "/chart" ? buatAlur(ringkasan, setLangkah) : undefined); ai.setInput(""); setGambar("");
  }
  async function scanAi() {
    if (!ticker && !gambar) { setGagal("Upload screenshot, atau buka halaman saham/chart dulu."); return; }
    setScanning(true); setGagal(""); setKartu(null);
    try {
      const r = await fetch("/api/ai/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticker, image: gambar || undefined, model: ai.model }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) ai.setStatus("kunci");
      else if (!r.ok) setGagal(j.error || "Scan gagal (" + r.status + ").");
      else setKartu(j);
    } catch { setGagal("Gagal menghubungi server."); }
    setScanning(false);
  }

  return <div className="swp-latar" onClick={tutup}>
    <style>{CSS}</style>
    <div className="swp" role="dialog" aria-modal="true" aria-label="AI StockWhisper" onClick={e => e.stopPropagation()}>
      <div className="swp-baris"><b style={{ flex: 1 }}>AI StockWhisper</b>
        {ai.status === "buka" && <>
          <button type="button" onClick={() => setLihat(!lihat)}>Riwayat</button>
          <button type="button" onClick={() => { setId(Date.now()); ai.setPesan([]); ai.setError(""); setKartu(null); setLihat(false); }}>Chat baru</button></>}
        <button type="button" aria-label="Tutup" onClick={tutup}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </div>
      {ai.status === "cek" ? <p>Memeriksa sesi…</p> : ai.status !== "buka" ?
        <form onSubmit={ai.unlock} className="swp-pin">
          <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN 6 digit" aria-label="PIN" value={ai.pin} onChange={e => ai.setPin(e.target.value.replace(/\D/g, ""))} />
          <button type="submit" disabled={ai.unlockLoading}>Buka</button>
          {ai.unlockError && <p>{ai.unlockError}</p>}
        </form> : <>
        <select aria-label="Model" value={ai.model} onChange={e => { ai.setModel(e.target.value); simpan("sw-ai-model", e.target.value); }}>
          {ai.models.map(m => <option key={m.id} value={m.id}>{m.nama}{m.vision ? " (gambar)" : ""}</option>)}
        </select>
        <div className="swp-isi">
          {lihat ? (riwayat.length ? riwayat.map(r => <button type="button" className="swp-lama" key={r.id} onClick={() => { setId(r.id); ai.setPesan(r.pesan); setLihat(false); }}>{r.judul}</button>) : <p>Belum ada riwayat.</p>) : <>
            {ai.pesan.map((p, i) => <div key={i} className={"swp-pesan " + p.role}>{p.role === "assistant" ? tebal(p.content) : p.content}
              {p.chip?.length > 0 && <small className="swp-jejak"><Tanda ok={!p.jejak?.some(j => !j.ok)} />{p.jejak?.some(j => !j.ok) ? "Selesai dengan kegagalan" : "Selesai"}</small>}
              {p.jejak?.map((j, n) => <small key={n} className="swp-jejak"><Tanda ok={j.ok} />{j.teks}</small>)}
              {i === ai.pesan.length - 1 && p.chip?.length > 0 && <div className="swp-chip">{p.chip.map(c => <button type="button" key={c} disabled={ai.loading} onClick={() => kirim(c)}>{c}</button>)}</div>}
            </div>)}
            {ai.loading && <p role="status">{langkah || "Menjawab…"}</p>}
            {scanning && <p>Memindai…</p>}
            {kartu && <Kartu k={kartu} />}
            {(ai.error || gagal) && <p>{ai.error || gagal}</p>}
          </>}
        </div>
        <div className="swp-chip">{chips.map(c => <button type="button" key={c} disabled={ai.loading} onClick={() => kirim(c)}>{c}</button>)}</div>
        {gambar && <div className="swp-baris"><img src={gambar} alt="Pratinjau screenshot" /><button type="button" onClick={() => setGambar("")}>Hapus gambar</button></div>}
        <div className="swp-baris">
          <label aria-label="Upload screenshot"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01" /></svg>
            <input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) keBase64(f, setGambar); e.target.value = ""; }} /></label>
          <button type="button" className="swp-scan" disabled={scanning} onClick={scanAi}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16" /></svg>Scan AI{ticker ? " " + ticker : ""}</button>
        </div>
        <form className="swp-baris" onSubmit={e => { e.preventDefault(); kirim(ai.input); }}>
          <input style={{ flex: 1 }} value={ai.input} onChange={e => ai.setInput(e.target.value)} placeholder={chips[urut % chips.length]} aria-label="Tulis pertanyaan" />
          <button type="submit" disabled={ai.loading}>Kirim</button>
        </form>
      </>}
    </div>
  </div>;
}

const CSS = `
.swp-latar{position:fixed;inset:0;z-index:1200;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.5)}
.swp{width:100%;max-width:560px;height:86dvh;display:flex;flex-direction:column;gap:8px;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));background:var(--popover,#0f172a);color:var(--foreground,#e2e8f0);border:1px solid var(--border,#1e293b);border-radius:18px 18px 0 0;font-size:13px;animation:swp-naik .28s ease-out}
.swp button,.swp label,.swp input,.swp select{min-height:44px;font:inherit;color:inherit;background:transparent;border:1px solid var(--border,#1e293b);border-radius:10px;padding:0 10px}
.swp input,.swp select{font-size:16px;min-width:0}.swp select option{color:#000}
.swp label{display:flex;align-items:center}
.swp-baris{display:flex;align-items:center;gap:6px}.swp-baris img{height:56px;border-radius:8px}
.swp-isi{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.swp-pesan{white-space:pre-wrap;margin:6px 0;padding:8px 10px;border-radius:10px;border:1px solid var(--border,#1e293b)}.swp-pesan.user{background:rgba(59,130,246,.18)}
.swp-chip{display:flex;gap:6px;overflow-x:auto;flex-shrink:0}.swp-chip button{white-space:nowrap;flex-shrink:0}
.swp .swp-scan{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--primary,#3b82f6);color:#fff;border:0}
.swp .swp-lama{display:block;width:100%;text-align:left;margin:4px 0}
.swp-pin{display:flex;flex-wrap:wrap;gap:8px}
.swp-kartu{border:1px solid var(--primary,#3b82f6);border-radius:12px;padding:10px;margin:6px 0;line-height:1.5}
.swp-jejak{display:flex;align-items:center;gap:4px;opacity:.75;margin-top:4px}
.swp-b{margin:8px 0;white-space:pre-wrap}.swp-b>b{display:block;color:var(--primary,#3b82f6)}
@keyframes swp-naik{from{transform:translateY(100%)}}
@media(prefers-reduced-motion:reduce){.swp{animation:none}}
`;
