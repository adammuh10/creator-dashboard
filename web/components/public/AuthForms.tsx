"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Cat } from "../ui/Brand";
import { Field, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { supabase, supabaseReady } from "@/lib/supabase";

function Box({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <main className="grid place-items-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[400px] rounded-3xl border border-line bg-card p-6 text-ink">
        <Cat alive className="h-10 w-12 text-accent" />
        <h1 className="font-display mt-2 text-[28px] font-bold">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-ink-2">{sub}</p>}
        <div className="mt-5">{children}</div>
      </motion.div>
    </main>
  );
}

function Demo() {
  return (
    <div className="mt-4 rounded-xl bg-hl-soft p-3 text-[13px]">
      Login belum diaktifkan (kunci Supabase belum diisi).{" "}
      <Link href="/ringkasan" className="font-semibold text-accent">Masuk ke mode demo →</Link>
    </div>
  );
}

/** Tombol Google hanya tampil kalau provider Google sudah diaktifkan di Supabase. */
const GOOGLE_ON = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1";

const origin = () => (typeof window !== "undefined" ? window.location.origin : "");

function Google({ label }: { label: string }) {
  return (
    <button
      type="button"
      className={`${btnGhost} w-full`}
      disabled={!supabaseReady}
      onClick={() => supabase()?.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origin()}/ringkasan` } })}
    >
      {label}
    </button>
  );
}

function Msg({ text, ok }: { text: string | null; ok?: boolean }) {
  if (!text) return null;
  return <p role="status" className={`mt-3 rounded-xl p-3 text-[13px] ${ok ? "bg-accent-soft" : "border border-line"}`}>{text}</p>;
}

export function MasukForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Box title="Masuk" sub="Selamat datang kembali.">
      {GOOGLE_ON && (
        <>
          <Google label="Masuk dengan Google" />
          <div className="my-4 flex items-center gap-3 text-[12px] text-ink-2"><span className="h-px flex-1 bg-line" />atau<span className="h-px flex-1 bg-line" /></div>
        </>
      )}
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const sb = supabase();
          if (!sb) return;
          setBusy(true);
          const { error } = await sb.auth.signInWithPassword({ email, password: pw });
          setBusy(false);
          if (error) setMsg("Email atau kata sandi salah.");
          else router.replace("/ringkasan");
        }}
      >
        <Field label="Email"><input id="masuk-email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Kata sandi"><input id="masuk-sandi" type="password" required autoComplete="current-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Link href="/lupa-sandi" className="block text-[13px] font-semibold text-accent">Lupa kata sandi?</Link>
        <button className={`${btnCls} w-full`} disabled={!supabaseReady || busy}>{busy ? "Memproses…" : "Masuk"}</button>
      </form>
      <Msg text={msg} />
      {!supabaseReady && <Demo />}
      <p className="mt-4 text-center text-[13px] text-ink-2">Belum punya akun? <Link href="/daftar" className="font-semibold text-accent">Daftar gratis</Link></p>
    </Box>
  );
}

export function DaftarForm() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [setuju, setSetuju] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Box title="Buat akun" sub="Gratis. Data contoh langsung tersedia.">
      {GOOGLE_ON && (
        <>
          <Google label="Daftar dengan Google" />
          <div className="my-4 flex items-center gap-3 text-[12px] text-ink-2"><span className="h-px flex-1 bg-line" />atau<span className="h-px flex-1 bg-line" /></div>
        </>
      )}
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const sb = supabase();
          if (!sb || !setuju) return;
          setBusy(true);
          const { error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: `${origin()}/ringkasan` } });
          setBusy(false);
          setMsg(error ? { t: error.message.includes("registered") ? "Email ini sudah terdaftar. Silakan masuk." : "Pendaftaran gagal. Coba lagi." } : { t: `Link verifikasi dikirim ke ${email}. Buka email untuk mengaktifkan akun.`, ok: true });
        }}
      >
        <Field label="Email"><input id="daftar-email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Kata sandi (minimal 8 karakter)"><input id="daftar-sandi" type="password" required minLength={8} autoComplete="new-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-[13px]">
          <input id="daftar-setuju" type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
          <span>Saya berusia 18 tahun ke atas dan setuju dengan <Link href="/syarat" className="font-semibold text-accent">Syarat Layanan</Link> serta <Link href="/privasi" className="font-semibold text-accent">Kebijakan Privasi</Link>.</span>
        </label>
        <button className={`${btnCls} w-full`} disabled={!supabaseReady || !setuju || busy}>{busy ? "Memproses…" : "Daftar"}</button>
      </form>
      {msg && <Msg text={msg.t} ok={msg.ok} />}
      {!supabaseReady && <Demo />}
      <p className="mt-4 text-center text-[13px] text-ink-2">Sudah punya akun? <Link href="/masuk" className="font-semibold text-accent">Masuk</Link></p>
    </Box>
  );
}

export function LupaForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <Box title="Lupa kata sandi" sub="Kami kirim link untuk membuat kata sandi baru.">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await supabase()?.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/sandi-baru` });
          setSent(true);
        }}
      >
        <Field label="Email"><input id="lupa-email" type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <button className={`${btnCls} w-full`} disabled={!supabaseReady}>Kirim link</button>
      </form>
      {/* pesan sama walau email tidak terdaftar, supaya akun tidak bisa ditebak */}
      <Msg text={sent ? "Kalau email itu terdaftar, link sudah dikirim. Berlaku 1 jam." : null} ok />
      {!supabaseReady && <Demo />}
    </Box>
  );
}

export function SandiBaruForm() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Box title="Kata sandi baru">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pw !== pw2) return setMsg("Kedua kata sandi tidak sama.");
          const { error } = (await supabase()?.auth.updateUser({ password: pw })) ?? { error: null };
          if (error) setMsg("Link sudah kedaluwarsa. Minta link baru.");
          else router.replace("/ringkasan");
        }}
      >
        <Field label="Kata sandi baru"><input id="sandi-baru" type="password" required minLength={8} autoComplete="new-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label="Ulangi"><input id="sandi-ulang" type="password" required minLength={8} autoComplete="new-password" className={inputCls} value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
        <button className={`${btnCls} w-full`} disabled={!supabaseReady}>Simpan & masuk</button>
      </form>
      <Msg text={msg} />
      {!supabaseReady && <Demo />}
    </Box>
  );
}
