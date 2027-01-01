"use client";
import useAi from "@/components/useAi";
import { Skeleton } from "@/components/ui";

export default function AiChat() {
  const { status, setStatus, pin, setPin, unlockLoading, setUnlockLoading, unlockError, setUnlockError, models, setModels, model, setModel, pesan, setPesan, input, setInput, loading, setLoading, error, setError, logRef, muatModel, unlock, kirim } = useAi();

  if (status === "cek") {
    return (
      <section className="panel aipanel aichat">
        <div className="phead">
          <h2>AI Chat</h2>
          <span>Khusus PIN</span>
        </div>
        <div className="sk2" aria-hidden="true">
          <Skeleton h={40} />
          <Skeleton w="92%" h={120} />
          <Skeleton h={44} />
        </div>
      </section>
    );
  }

  if (status === "kunci") {
    return (
      <section className="panel aipanel aichat">
        <div className="phead">
          <h2>AI Chat</h2>
          <span>Khusus PIN</span>
        </div>
        <form className="aiunlock" onSubmit={unlock}>
          <label htmlFor="ai-pin">Masukkan PIN 6 digit</label>
          <input
            id="ai-pin"
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            aria-invalid={unlockError ? "true" : undefined}
            autoFocus
          />
          <button className="btnind" type="submit" disabled={unlockLoading || pin.length !== 6}>
            {unlockLoading ? "Memeriksa..." : "Buka"}
          </button>
          {unlockError && (
            <p className="aierror" role="alert">
              {unlockError}
            </p>
          )}
        </form>
      </section>
    );
  }

  const free = models.filter((m) => m.provider === "openrouter");
  const gateway = models.filter((m) => m.provider === "gateway");

  return (
    <section className="panel aipanel aichat">
      <div className="phead">
        <h2>AI Chat</h2>
        <span>{models.length ? models.length + " model" : "Model belum tersedia"}</span>
      </div>
      <div className="aichattop">
        <label htmlFor="ai-model">Model</label>
        <select
          id="ai-model"
          value={model}
          onChange={(e) => {
            setModel(e.target.value);
            setError("");
          }}
          disabled={!models.length || loading}
        >
          {!models.length && <option value="">Tidak ada model tersedia</option>}
          {free.length > 0 && (
            <optgroup label="OpenRouter Free">
              {free.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} · {m.nama}
                </option>
              ))}
            </optgroup>
          )}
          {gateway.length > 0 && (
            <optgroup label="Gateway">
              {gateway.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} · {m.nama}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      <div className="aichatlog" ref={logRef} aria-live="polite">
        {!pesan.length && !loading && (
          <p className="kosong">Tanya apa saja. Riwayat chat tidak disimpan.</p>
        )}
        {pesan.map((m, i) => (
          <div key={i} className={"aimsg " + (m.role === "user" ? "user" : "bot")}>
            <b>{m.role === "user" ? "Kamu" : "AI"}</b>
            <p>{m.content}</p>
          </div>
        ))}
        {loading && (
          <div className="aimsg bot">
            <b>AI</b>
            <p className="aimengetik">Sedang menjawab...</p>
          </div>
        )}
      </div>
      {error && (
        <p className="aierror" role="alert">
          {error}
        </p>
      )}
      <form className="aichatform" onSubmit={kirim}>
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Tulis pesan..."
          aria-label="Pesan"
          disabled={loading}
        />
        <button className="btnind" type="submit" disabled={loading || !input.trim() || !model}>
          {loading ? "Mengirim..." : "Kirim"}
        </button>
      </form>
    </section>
  );
}
