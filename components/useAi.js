"use client";
import { useEffect, useRef, useState } from "react";

// Logika PIN, model, dan kirim. Dipakai halaman /ai dan panel melayang.
export default function useAi() {
  const [status, setStatus] = useState("cek");
  const [pin, setPin] = useState("");
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [models, setModels] = useState([]);
  const [model, setModel] = useState("");
  const [pesan, setPesan] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const logRef = useRef(null);
  const henti = useRef(null);
  const stop = () => henti.current?.abort();

  async function muatModel() {
    const r = await fetch("/api/ai/models", { cache: "no-store" });
    if (r.status === 401) {
      setStatus("kunci");
      return false;
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Gagal memuat daftar model.");
    const list = Array.isArray(j.models) ? j.models : [];
    setModels(list);
    setModel((lama) => (lama && list.some((m) => m.id === lama) ? lama : list[0]?.id || ""));
    setStatus("buka");
    return true;
  }

  useEffect(() => {
    muatModel().catch((e) => {
      setStatus("kunci");
      setUnlockError(e.message || "Gagal memeriksa sesi.");
    });
  }, []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pesan, loading]);

  async function unlock(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setUnlockError("PIN harus 6 digit angka.");
      return;
    }
    setUnlockLoading(true);
    setUnlockError("");
    try {
      const r = await fetch("/api/ai/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setUnlockError(j.error || "PIN salah.");
        setPin("");
        return;
      }
      setPin("");
      await muatModel();
    } catch {
      setUnlockError("Gagal menghubungi server. Coba lagi.");
    } finally {
      setUnlockLoading(false);
    }
  }

  async function kirim(e, teksLain, gambar, alur) {
    e?.preventDefault();
    const teks = (teksLain ?? input).trim();
    if (!teks || loading) return;
    if (!model) {
      setError("Pilih model dulu.");
      return;
    }
    const berikut = [...pesan, { role: "user", content: teks, waktu: Date.now() }];
    const ctrl = (henti.current = new AbortController());
    setPesan(berikut);
    setInput("");
    setLoading(true);
    setError("");
    try {
      // satu permintaan ke route chat; null berarti sesi habis
      const minta = async (messages, image) => {
        if (ctrl.signal.aborted) throw new Error("Dihentikan.");
        // satu controller per permintaan: dibatalkan tombol stop atau batas 120 detik
        const c = new AbortController();
        const batal = () => c.abort();
        ctrl.signal.addEventListener("abort", batal);
        const t = setTimeout(batal, 120000);
        let r, j;
        try {
          r = await fetch("/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model, messages, image: image || undefined }),
            signal: c.signal,
          });
          j = await r.json().catch(() => ({}));
          if (c.signal.aborted) throw new Error();
        } catch {
          throw new Error(ctrl.signal.aborted ? "Dihentikan." : c.signal.aborted ? "Model tidak membalas dalam 120 detik." : "Gagal menghubungi server. Coba lagi.");
        } finally {
          clearTimeout(t);
          ctrl.signal.removeEventListener("abort", batal);
        }
        if (r.status === 401) {
          setPesan([]);
          setStatus("kunci");
          setUnlockError("Sesi berakhir. Masukkan PIN lagi.");
          return null;
        }
        if (!r.ok) throw new Error(j.error || "Gagal mendapatkan jawaban.");
        if (typeof j.message?.content !== "string") throw new Error("Jawaban model kosong.");
        return j.message.content;
      };
      // pasang atau ganti jawaban tepat sesudah pertanyaan ini; diabaikan kalau chat sudah diganti
      const tanya = berikut[berikut.length - 1];
      const tampil = (jawab) => setPesan((p) => (p.includes(tanya) ? [...p.slice(0, p.indexOf(tanya) + 1), jawab] : p));
      const isi = alur ? await alur(berikut, minta, gambar, tampil, ctrl.signal) : await minta(berikut, gambar);
      if (isi == null) return;
      tampil(typeof isi === "string" ? { role: "assistant", content: isi || "Model tidak memberi jawaban. Coba kirim lagi." } : isi);
    } catch (err) {
      if (!ctrl.signal.aborted) setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return { status, setStatus, pin, setPin, unlockLoading, setUnlockLoading, unlockError, setUnlockError, models, setModels, model, setModel, pesan, setPesan, input, setInput, loading, setLoading, error, setError, logRef, muatModel, unlock, kirim, stop };
}
