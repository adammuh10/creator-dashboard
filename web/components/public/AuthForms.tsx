"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Cat } from "../ui/Brand";
import { Field, PasswordInput, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { supabase, supabaseReady } from "@/lib/supabase";
import { SITE } from "@/lib/site";

function Box({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <main className="grid place-items-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[400px] rounded-3xl border border-line bg-card p-6 text-ink">
        <Cat alive className="h-10 w-12 text-link" />
        <h1 className="font-display mt-2 text-[28px] font-bold">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-ink-2">{sub}</p>}
        <div className="mt-5">{children}</div>
      </motion.div>
    </main>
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
        <Field label="Kata sandi"><PasswordInput id="masuk-sandi" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Link href="/lupa-sandi" className="block text-[13px] font-semibold text-link">Lupa kata sandi?</Link>
        <button className={`${btnCls} w-full`} disabled={!supabaseReady || busy}>{busy ? "Memproses…" : "Masuk"}</button>
      </form>
      <Msg text={msg} />
      <p className="mt-4 text-center text-[13px] text-ink-2">Belum punya akses? <Link href="/daftar" className="font-semibold text-link">Cara mendapatkannya</Link></p>
    </Box>
  );
}

/** Undangan dari email (akses setelah beli) membuka situs dengan sesi baru: arahkan ke buat kata sandi. */
export function TautanUndangan() {
  const router = useRouter();
  useEffect(() => {
    if (!/type=invite/.test(window.location.hash)) return;
    supabase()?.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/sandi-baru");
    });
  }, [router]);
  return null;
}

/** Pengganti halaman daftar: akses didapat setelah membeli, bukan daftar sendiri. */
export function AksesInfo() {
  return (
    <Box title="Dapatkan akses" sub="Akun dibuat setelah pembelian, jadi tidak ada formulir daftar.">
      <ol className="space-y-3">
        {[
          ["Beli akses", SITE.beli ? "Lewat halaman lynk.id kami." : "Lewat halaman lynk.id kami. Linknya segera tersedia."],
          ["Cek email", "Undangan masuk dikirim ke email yang kamu pakai saat membeli."],
          ["Buat kata sandi", `Buka undangan itu, buat kata sandi, dan dashboard langsung terbuka.${GOOGLE_ON ? " Bisa juga masuk dengan Google memakai email yang sama." : ""}`],
        ].map(([j, d], i) => (
          <li key={j} className="flex gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--c1)] text-[12px] font-bold text-[var(--on-c1)]">{i + 1}</span>
            <span>
              <b className="block text-[14px]">{j}</b>
              <span className="text-[13px] text-ink-2">{d}</span>
            </span>
          </li>
        ))}
      </ol>
      {SITE.beli && (
        <a href={SITE.beli} target="_blank" rel="noopener" className={`${btnCls} mt-5 w-full`}>Beli akses di lynk.id ↗</a>
      )}
      <p className="mt-4 text-center text-[13px] text-ink-2">Sudah beli? <Link href="/masuk" className="font-semibold text-link">Masuk</Link></p>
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
        <Field label="Kata sandi baru"><PasswordInput id="sandi-baru" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label="Ulangi"><PasswordInput id="sandi-ulang" required minLength={8} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
        <button className={`${btnCls} w-full`} disabled={!supabaseReady}>Simpan & masuk</button>
      </form>
      <Msg text={msg} />
    </Box>
  );
}
