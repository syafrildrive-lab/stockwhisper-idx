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
const Ikon = ({ d, s = 16, c }) => <svg className={c} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const I = {
  riwayat: "M4 7h16M4 12h16M4 17h16", titik: "M12 5h.01M12 12h.01M12 19h.01", plus: "M12 5v14M5 12h14",
  turun: "M6 9l6 6 6-6", kirim: "M12 19V5M5 12l7-7 7 7", cek: "M20 6L9 17l-5-5", silang: "M6 6l12 12M18 6L6 18",
  putar: "M21 12a9 9 0 11-6.2-8.56", s: "M16.5 7.5C15.5 6 14 5 12 5c-2.5 0-4.5 1.4-4.5 3.5 0 4.5 9 2.5 9 7 0 2.1-2 3.5-4.5 3.5-2 0-3.5-1-4.5-2.5",
  kunci: "M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.8-3.8a6 6 0 01-7.9 7.9l-6.9 6.9a2.1 2.1 0 01-3-3l6.9-6.9a6 6 0 017.9-7.9l-3.8 3.8z",
};
const bersih = t => t.replace(/^\[(Beranda|Chart|Radar|Watchlist|Arus asing), saham [^\]]*\]\s*/, "");
const pendek = n => n.replace(/^[^:]{1,20}:\s*/, "").replace(/\s*\(free\)/i, "");
const KartuTool = ({ daftar }) => daftar.map((k, i) => <div key={i} className="swp-tool">
  <Ikon d={I.kunci} s={14} /><span>{k.label}</span>
  {k.status === "jalan" ? <Ikon d={I.putar} s={14} c="swp-putar" /> : <Ikon d={k.status === "ok" ? I.cek : I.silang} s={14} c={"swp-" + k.status} />}
</div>);

export default function AiPanel(props) {
  return process.env.NEXT_PUBLIC_AI_PANEL === "1" ? <Panel {...props} /> : null;
}

function Panel({ tutup }) {
  const path = usePathname() || "/";
  const ai = useAi();
  const [konteks, chips] = HALAMAN[path.startsWith("/saham/") ? "/saham" : path] || HALAMAN["/"];
  const ticker = path.startsWith("/saham/") ? path.split("/")[2].toUpperCase() : path === "/chart" ? (() => { try { return localStorage.getItem("sw-ticker-aktif"); } catch { return null; } })() : null;
  const [menu, setMenu] = useState("");
  const [tool, setTool] = useState([]);
  const [grafik, setGrafik] = useState(null);
  const [adaZona, setAdaZona] = useState(false);
  const [gambar, setGambar] = useState("");
  const [riwayat, setRiwayat] = useState(() => baca("sw-ai-riwayat", []));
  const [id, setId] = useState(() => Date.now());
  const [lihat, setLihat] = useState(false);
  const [kartu, setKartu] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [gagal, setGagal] = useState("");
  const [langkah, setLangkah] = useState("");
  const ringkasan = useRef(null);
  useEffect(() => { if (path === "/chart") panggilChart("getState").then(s => { ringkasan.current = ringkas(s); setGrafik(ringkasan.current); }).catch(() => {}); }, [path]);
  useEffect(() => { if (!ai.loading) { setLangkah(""); setTool([]); } }, [ai.loading]);
  useEffect(() => { if (!ai.loading) panggilChart("adaZona").then(setAdaZona, () => setAdaZona(false)); }, [ai.loading]);
  useEffect(() => { const el = ai.logRef.current; if (el) el.scrollTop = el.scrollHeight; }, [tool, kartu, scanning]);

  useEffect(() => { const m = baca("sw-ai-model", ""); if (ai.models.some(x => x.id === m)) ai.setModel(m); }, [ai.models]);
  useEffect(() => {
    if (!ai.pesan.length) return;
    setRiwayat(r => { const baru = [{ id, judul: ai.pesan[0].content.slice(0, 60), pesan: ai.pesan }, ...r.filter(x => x.id !== id)].slice(0, 20); simpan("sw-ai-riwayat", baru); return baru; });
  }, [ai.pesan]);

  const konteksTeks = t => ticker ? `[${konteks}, saham ${ticker}] ${t}` : t;
  function kirim(t) {
    if (!t.trim() || ai.loading) return;
    setTool([]); setLihat(false); ai.kirim(null, konteksTeks(t), gambar, path === "/chart" ? buatAlur(ringkasan, setLangkah, setTool) : undefined); ai.setInput(""); setGambar("");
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

  const buka = ai.status === "buka";
  const pertama = ai.pesan.find(p => p.role === "user");
  const akhir = ai.pesan[ai.pesan.length - 1];
  const saran = [...new Set([...(akhir?.chip || []), ...chips])];
  const dipilih = ai.models.find(m => m.id === ai.model);
  const kode = grafik?.ticker || ticker;
  const judulPil = kode ? kode + (grafik?.timeframe ? " · " + grafik.timeframe : "") : konteks;
  const chatBaru = () => { ai.stop(); setId(Date.now()); ai.setPesan([]); ai.setError(""); setGagal(""); setKartu(null); setLihat(false); setMenu(""); };
  const alih = m => setMenu(menu === m ? "" : m);

  return <div className="swp" role="dialog" aria-modal="true" aria-label="AI StockWhisper">
    <style>{CSS}</style>
    <div className="swp-kolom">
      <header className="swp-kepala">
        <button type="button" className="swp-bulat" aria-label="Riwayat" disabled={!buka} onClick={() => { setLihat(!lihat); setMenu(""); }}><Ikon d={I.riwayat} /></button>
        <div className="swp-pil"><i />{judulPil}</div>
        <button type="button" className="swp-bulat" aria-label="Opsi lainnya" onClick={() => alih("titik")}><Ikon d={I.titik} /></button>
        {menu === "titik" && <div className="swp-menu kanan">
          {buka && <button type="button" onClick={chatBaru}>Chat baru</button>}
          <button type="button" onClick={tutup}>Tutup</button>
        </div>}
      </header>

      <div className="swp-isi" ref={ai.logRef}>
        {ai.status === "cek" ? <p>Memeriksa sesi…</p> : !buka ?
          <form onSubmit={ai.unlock} className="swp-pin">
            <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN 6 digit" aria-label="PIN" value={ai.pin} onChange={e => ai.setPin(e.target.value.replace(/\D/g, ""))} />
            <button type="submit" disabled={ai.unlockLoading}>Buka</button>
            {ai.unlockError && <p>{ai.unlockError}</p>}
          </form>
        : lihat ? (riwayat.length ? riwayat.map(r => <button type="button" className="swp-lama" key={r.id} onClick={() => { ai.stop(); setId(r.id); ai.setPesan(r.pesan); setKartu(null); setLihat(false); }}>{bersih(r.judul)}</button>) : <p>Belum ada riwayat.</p>)
        : <>
          {pertama && <div><h2>{bersih(pertama.content)}</h2>{pertama.waktu && <small>{new Date(pertama.waktu).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</small>}</div>}
          {ai.pesan.map((p, i) => {
            if (p.role === "user") return <div key={i} className="swp-user">{bersih(p.content)}</div>;
            const hidup = ai.loading && tool.length > 0 && i === ai.pesan.length - 1;
            return <div key={i} className="swp-jawab">
              {!hidup && p.kartu && <KartuTool daftar={p.kartu} />}
              <div className="swp-teks"><span className="swp-logo"><Ikon d={I.s} s={14} /></span><div>{tebal(p.content)}</div></div>
            </div>;
          })}
          {ai.loading && tool.length > 0 && <div className="swp-jawab"><KartuTool daftar={tool} /></div>}
          {scanning && <p>Memindai…</p>}
          {kartu && <Kartu k={kartu} />}
          {(ai.error || gagal) && <p role="alert">{ai.error || gagal}</p>}
        </>}
      </div>

      {buka && <div className="swp-bawah">
        {adaZona && <div className="swp-chip">
          <button type="button" onClick={tutup}>Lihat di chart</button>
          <button type="button" onClick={() => panggilChart("hapusZona").then(() => setAdaZona(false), e => setGagal(e.message))}>Hapus gambar AI</button>
        </div>}
        <div className="swp-chip">{saran.map(c => <button type="button" key={c} disabled={ai.loading} onClick={() => kirim(c)}>{c}</button>)}</div>
        {ai.loading && <div className="swp-status" role="status"><span className="swp-logo"><Ikon d={I.s} s={10} /></span><span>{langkah || "Berpikir..."}</span></div>}
        {gambar && <div className="swp-gambar"><img src={gambar} alt="Pratinjau screenshot" /><button type="button" onClick={() => setGambar("")}>Hapus gambar</button></div>}
        {menu === "plus" && <div className="swp-menu bawah">
          <label>Upload screenshot<input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) keBase64(f, setGambar); e.target.value = ""; setMenu(""); }} /></label>
          <button type="button" disabled={scanning} onClick={() => { setMenu(""); setLihat(false); scanAi(); }}>Scan AI{ticker ? " " + ticker : ""}</button>
        </div>}
        <div ref={el=>{if(el&&!el.dataset.muter){el.dataset.muter="1";const sv=document.createElement("style");sv.id="sw-vela";sv.textContent=".swp-bingkai::before{content:""!important;position:absolute!important;inset:0!important;border-radius:inherit!important;padding:1.5px!important;background:linear-gradient(90deg,#2563eb,#22d3ee,#8b5cf6)!important;-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0)!important;-webkit-mask-composite:xor!important;mask-composite:exclude!important;pointer-events:none!important;opacity:1!important}.swp-bingkai.mikir::before{opacity:1!important;background:conic-gradient(from var(--sw-sudut,0deg),#fff 0deg,rgba(165,243,252,.95) 60deg,rgba(34,211,238,.85) 140deg,rgba(34,211,238,.85) 260deg,rgba(165,243,252,.95) 320deg,#fff 360deg)!important;filter:drop-shadow(0 0 6px rgba(34,211,238,.45))!important}";document.head.appendChild(sv);let a=0,l=performance.now();const jalan=t=>{a=(a+(t-l)*(el.classList.contains("mikir")?0.18:0))%360;l=t;el.style.setProperty("--sw-sudut",a+"deg");requestAnimationFrame(jalan)};requestAnimationFrame(jalan)}}} className={"swp-bingkai" + (window.CSS?.registerProperty ? " putar" : "") + (ai.loading ? " mikir" : "")}>
          <form className="swp-kotak" onSubmit={e => { e.preventDefault(); kirim(ai.input); }}>
            <div className="swp-aksen" />
            <input value={ai.input} onChange={e => ai.setInput(e.target.value)} placeholder="Ajukan pertanyaan lanjutan..." aria-label="Tulis pertanyaan" />
            <div className="swp-alat">
              <button type="button" className="swp-bulat kecil" aria-label="Tambah" onClick={() => alih("plus")}><Ikon d={I.plus} /></button>
              <button type="button" className="swp-model" aria-haspopup="dialog" onClick={() => alih("model")}><span>{dipilih ? pendek(dipilih.nama) : "Pilih model"}</span><Ikon d={I.turun} s={14} /></button>
              {ai.loading
                ? <button key="stop" type="button" className="swp-stop" aria-label="Hentikan" onClick={ai.stop}><i /></button>
                : <button key="kirim" type="submit" className="swp-kirim" aria-label="Kirim" disabled={!ai.input.trim()}><Ikon d={I.kirim} /></button>}
            </div>
          </form>
        </div>
      </div>}
    </div>

    {menu === "model" && <div className="swp-tirai" onClick={() => setMenu("")}>
      <div className="swp-lembar" role="dialog" aria-label="Pilih model" onClick={e => e.stopPropagation()}>
        <i /><h2>Pilih model</h2>
        <div role="radiogroup">{ai.models.map(m => <button type="button" role="radio" aria-checked={m.id === ai.model} key={m.id} onClick={() => { ai.setModel(m.id); simpan("sw-ai-model", m.id); setMenu(""); }}>
          <span>{pendek(m.nama)}</span>
          {m.id.endsWith(":free") && <small>free</small>}
          {m.vision && <small className="tag">gambar</small>}
          <b />
        </button>)}</div>
      </div>
    </div>}
  </div>;
}

const CSS = `
.swp{--g:#2c2c2c;--k:#232428;--a:#9ca3af;position:fixed;inset:0;z-index:1200;background:#141518;color:#f4f4f5;font-size:14px;line-height:1.5}
.swp *{box-sizing:border-box}
.swp-kolom{height:100%;max-width:560px;margin:auto;display:flex;flex-direction:column}
.swp button,.swp label,.swp input{font:inherit;color:inherit;background:transparent;border:1px solid var(--g);border-radius:12px;min-height:40px;padding:0 12px;margin:0;cursor:pointer}
.swp button:disabled{opacity:.4}.swp input{font-size:16px;min-width:0;cursor:text}
.swp h2{font-size:16px;font-weight:600;line-height:22px;margin:0}.swp small{color:var(--a);font-size:12px}
.swp-kepala{position:relative;display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px;border-bottom:1px solid var(--g)}
.swp .swp-bulat{width:40px;height:40px;flex-shrink:0;padding:0;display:grid;place-items:center;border-radius:50%;background:var(--k);color:var(--a)}
.swp .swp-bulat.kecil{width:32px;height:32px;min-height:32px;background:transparent}
.swp-pil{display:flex;align-items:center;gap:8px;height:32px;padding:0 14px;border:1px solid var(--g);border-radius:99px;background:var(--k);font-size:12px}
.swp-pil i{width:8px;height:8px;border-radius:50%;background:#3b82f6}
.swp-menu{display:flex;flex-direction:column;background:#1b1c20;border:1px solid var(--g);border-radius:12px;padding:4px;z-index:2}
.swp-menu.kanan{position:absolute;right:16px;top:100%}.swp-menu.bawah{align-self:flex-start}
.swp .swp-menu>*{border:0;text-align:left;display:flex;align-items:center}
.swp-isi{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:16px}
.swp-isi>*{flex-shrink:0}
.swp-user{align-self:flex-end;max-width:82%;padding:10px 16px;background:var(--k);border:1px solid var(--g);border-radius:16px;white-space:pre-wrap;overflow-wrap:anywhere}
.swp-jawab{display:flex;flex-direction:column;gap:8px}
.swp-teks{display:flex;gap:10px}.swp-teks>div{min-width:0;white-space:pre-wrap;overflow-wrap:anywhere}
.swp-logo{display:inline-grid;place-items:center;width:24px;height:24px;flex-shrink:0;border-radius:50%;background:var(--k);border:1px solid var(--g);color:#3b82f6}
.swp-tool{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#1b1c20;border:1px solid var(--g);border-radius:8px;font-size:12px;color:var(--a)}
.swp-tool span{flex:1}.swp-ok{color:#22c55e}.swp-gagal{color:#ef4444}
.swp-putar{color:#3b82f6;animation:swp-putar 1s linear infinite}
.swp-bawah{display:flex;flex-direction:column;gap:10px;padding:8px 16px calc(12px + env(safe-area-inset-bottom,0px))}
.swp-chip{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
.swp .swp-chip button{flex-shrink:0;white-space:nowrap;border-radius:99px;min-height:32px;font-size:12px;color:var(--a)}
.swp-status{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--a)}
.swp-status .swp-logo{width:16px;height:16px}.swp-status>span:last-child{animation:swp-denyut 1.6s ease-in-out infinite}
.swp-gambar{display:flex;align-items:center;gap:8px}.swp-gambar img{height:56px;border-radius:8px}
@property --sw-sudut{syntax:"<angle>";initial-value:0deg;inherits:true}
.swp-bingkai{position:relative;isolation:isolate;padding:1px;border-radius:16px}
.swp-bingkai::before{content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;padding:1.5px;pointer-events:none;background:linear-gradient(90deg,#2563eb,#22d3ee,#8b5cf6);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.swp-bingkai.putar::before{background:conic-gradient(from var(--sw-sudut,0deg),#fff 0deg,rgba(255,255,255,.45) 35deg,rgba(255,255,255,.14) 90deg,rgba(255,255,255,.14) 300deg,rgba(255,255,255,.45) 340deg,#fff 360deg);animation:none}
.swp-bingkai.putar.mikir::before{animation-duration:1.2s}
@keyframes sw-muter{to{--sw-sudut:360deg}}
.swp-kotak{position:relative;z-index:1;margin:0;background:#1a1b1f;border-radius:15px;overflow:hidden}
.swp-aksen{height:2px;background:linear-gradient(90deg,transparent,rgba(59,130,246,.85) 30%,#06b6d4,rgba(59,130,246,.85) 70%,transparent)}
.swp .swp-kotak input{width:100%;border:0;outline:0;padding:0 12px;min-height:44px}

.swp-alat{display:flex;align-items:center;gap:6px;padding:0 10px 10px}
.swp .swp-model{display:flex;align-items:center;gap:4px;min-width:0;border:0;min-height:32px;padding:0 8px;font-size:12px;color:var(--a)}
.swp-model span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.swp .swp-kirim,.swp .swp-stop{margin-left:auto;flex-shrink:0;width:32px;height:32px;min-height:32px;padding:0;border:0;display:grid;place-items:center}
.swp .swp-kirim{border-radius:50%;background:#3b82f6;color:#fff}
.swp .swp-stop{border-radius:8px;background:#f4f4f5}.swp-stop i{width:12px;height:12px;border-radius:3px;background:#141518}
.swp-tirai{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.6)}
.swp-lembar{display:flex;flex-direction:column;width:100%;max-width:560px;max-height:72%;margin:0 auto;background:#1b1c20;border:1px solid var(--g);border-bottom:0;border-radius:24px 24px 0 0;padding-bottom:env(safe-area-inset-bottom,0px);animation:swp-naik .22s ease-out}
.swp-lembar>i{width:36px;height:4px;flex-shrink:0;border-radius:99px;background:var(--g);margin:10px auto 6px}
.swp-lembar h2{padding:10px 16px;border-bottom:1px solid var(--g)}.swp-lembar [role=radiogroup]{min-height:0;overflow-y:auto}
.swp .swp-lembar [role=radio]{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:0 16px;border:0;border-bottom:1px solid var(--g);border-radius:0;text-align:left;font-size:13px}
.swp-lembar [role=radio] span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.swp small.tag{border:1px solid var(--g);background:var(--k);border-radius:8px;padding:0 6px}
.swp-lembar b{margin-left:auto;flex-shrink:0;width:20px;height:20px;border-radius:50%;border:1px solid #6b7280}
.swp-lembar [aria-checked=true] b{border:6px solid #3b82f6;background:#fff}
.swp .swp-lama{width:100%;text-align:left}
.swp-pin{display:flex;flex-wrap:wrap;gap:8px}
.swp-kartu{border:1px solid var(--g);background:#1b1c20;border-radius:12px;padding:12px;font-size:13px}
.swp-b{margin:8px 0;white-space:pre-wrap}.swp-b>b{display:block;color:#3b82f6}
@keyframes swp-putar{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes swp-denyut{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes swp-naik{from{transform:translateY(100%)}}
@media(prefers-reduced-motion:reduce){.swp *{animation:none!important}.swp-bingkai.putar::before{animation:none;background:linear-gradient(90deg,#2563eb,#22d3ee,#8b5cf6)}}
`;
