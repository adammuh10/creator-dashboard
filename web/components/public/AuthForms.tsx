"use client";

import { Turnstile, captcha, captchaSiap, turnstileKey, useCaptchaAktif } from "./Turnstile";
import { Icon } from "../ui/Icon";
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
      <div className="hal-masuk w-full max-w-[400px] rounded-3xl border border-line bg-card p-6 text-ink">
        <Cat alive className="h-10 w-12 text-link" />
        <h1 className="font-display mt-2 text-[28px] font-bold">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-ink-2">{sub}</p>}
        <div className="mt-5">{children}</div>
      </div>
    </main>
  );
}

/** Tombol Google hanya tampil kalau provider Google sudah diaktifkan di Supabase. */
const GOOGLE_ON = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1";

/** Error dari pemeriksaan anti-bot, bukan dari email/kata sandi. Kode kecil di akhir membantu melacak penyebab. */
function pesanCaptcha(error: { message: string }, tok: string) {
  if (!/captcha/i.test(error.message)) return null;
  const kode = !turnstileKey() ? "K0" : !tok ? "T0" : "S1";
  return `Pemeriksaan keamanan gagal. Muat ulang halaman lalu coba lagi. (kode ${kode})`;
}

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
  // sesi masih aktif: tidak perlu masuk lagi, langsung ke dashboard
  useEffect(() => {
    supabase()?.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/ringkasan");
    });
  }, [router]);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tok, setTok] = useState("");
  const aktif = useCaptchaAktif();
  const [ulang, setUlang] = useState(0);
  // dikeluarkan otomatis: batas perangkat terlampaui, atau diakhiri dari halaman admin
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("keluar");
    if (k === "batas") setMsg("Kamu keluar dari perangkat ini karena akunmu baru dipakai masuk di perangkat lain, dan jumlah perangkatnya melebihi batas. Masuk lagi kalau ini perangkatmu.");
    else if (k) setMsg("Sesimu sudah diakhiri. Silakan masuk lagi.");
  }, []);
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
          const { error } = await sb.auth.signInWithPassword({ email, password: pw, options: captcha(tok) });
          setBusy(false);
          setUlang((n) => n + 1);
          if (error) setMsg(pesanCaptcha(error, tok) ?? (/invalid login|credentials/i.test(error.message) ? "Email atau kata sandi salah." : /confirm/i.test(error.message) ? "Email belum dikonfirmasi. Buka link di email pendaftaran dulu." : /banned/i.test(error.message) ? "Akun ini dinonaktifkan. Kalau menurutmu ini keliru, hubungi kami lewat halaman pembelian di lynk.id." : "Belum bisa masuk. Coba lagi sebentar."));
          else router.replace("/ringkasan");
        }}
      >
        <Field label="Email"><input id="masuk-email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Kata sandi"><PasswordInput id="masuk-sandi" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Link href="/lupa-sandi" className="block text-[13px] font-semibold text-link">Lupa kata sandi?</Link>
        <Turnstile onToken={setTok} ulang={ulang} />
        <button className={`${btnCls} w-full`} disabled={!supabaseReady || busy || !captchaSiap(tok, aktif)}><Icon name="arrow" className="h-4 w-4 shrink-0" />{busy ? "Memproses…" : "Masuk"}</button>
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
    const jenis = window.location.hash.match(/type=(invite|signup)/)?.[1];
    if (!jenis) return;
    supabase()?.auth.getSession().then(({ data }) => {
      // undangan: buat kata sandi dulu; daftar sendiri: kata sandi sudah dibuat, langsung ke dashboard
      if (data.session) router.replace(jenis === "invite" ? "/sandi-baru" : "/ringkasan");
    });
  }, [router]);
  return null;
}

type StatusLink = "memuat" | "ok" | "dipakai" | "dicabut" | "tidak_ada" | "tanpa";

/** Status link daftar dari server. Fungsi pengecek belum dipasang (SQL admin belum dijalankan): anggap ok. */
async function cekLink(k: string): Promise<StatusLink> {
  const { data, error } = (await supabase()?.rpc("cek_undangan", { k })) ?? { data: "ok", error: null };
  if (error) return "ok";
  return (["ok", "dipakai", "dicabut", "tidak_ada"].includes(data as string) ? data : "tidak_ada") as StatusLink;
}

const PESAN_LINK: Record<Exclude<StatusLink, "memuat" | "ok">, { judul: string; isi: string }> = {
  tanpa: { judul: "Butuh link khusus", isi: "Akun Kreatorku dibuat lewat link khusus yang kami kirim setelah pembelian. Cek WhatsApp atau email yang kamu pakai saat membeli, lalu buka link dari sana." },
  tidak_ada: { judul: "Link tidak dikenali", isi: "Pastikan kamu membuka link lengkap dari pesan kami. Kadang bagian akhirnya terpotong saat disalin." },
  dipakai: { judul: "Link sudah dipakai", isi: "Link ini sudah dipakai untuk membuat akun. Satu link hanya untuk satu akun. Kalau itu akunmu, silakan masuk (baru daftar? buka dulu link konfirmasi di emailmu, cek juga folder Spam). Lupa email yang dipakai? Hubungi kami lewat halaman pembelian di lynk.id." },
  dicabut: { judul: "Link tidak berlaku", isi: "Link ini sudah tidak berlaku. Kalau kamu sudah membeli, hubungi kami lewat halaman pembelian di lynk.id, nanti kami kirim link baru." },
};

/** Daftar lewat link sekali pakai /daftar/baru?k=... yang dibuat di halaman Admin setelah pembelian. */
export function DaftarForm() {
  const router = useRouter();
  const [k, setK] = useState("");
  const [status, setStatus] = useState<StatusLink>("memuat");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [setuju, setSetuju] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tok, setTok] = useState("");
  const aktif = useCaptchaAktif();
  const [ulang, setUlang] = useState(0);
  useEffect(() => {
    const kode = (new URLSearchParams(window.location.search).get("k") ?? "").trim();
    setK(kode);
    if (!kode) setStatus("tanpa");
    else cekLink(kode).then(setStatus);
  }, []);

  if (status === "memuat")
    return (
      <Box title="Daftar">
        <p className="text-[14px] text-ink-2">Memeriksa link…</p>
      </Box>
    );
  if (status !== "ok") {
    const p = PESAN_LINK[status];
    return (
      <Box title={p.judul}>
        <p className="text-[14px] text-ink-2">{p.isi}</p>
        <div className="mt-5 flex flex-col gap-2">
          <Link href="/masuk" className={`${btnCls} w-full`}><Icon name="arrow" className="h-4 w-4 shrink-0" />Masuk</Link>
          {SITE.beli && status !== "dipakai" && <a href={SITE.beli} target="_blank" rel="noopener" className={`${btnGhost} w-full`}>Halaman pembelian di lynk.id ↗</a>}
        </div>
      </Box>
    );
  }
  return (
    <Box title="Daftar" sub="Buat akun Kreatorku. Link ini khusus untukmu dan hanya bisa dipakai sekali.">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const sb = supabase();
          if (!sb) return;
          if (pw.length < 8) return setMsg({ t: "Kata sandi minimal 8 karakter." });
          if (!setuju) return setMsg({ t: "Centang persetujuan Syarat & Privasi dulu." });
          setBusy(true);
          const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: `${origin()}/masuk`, data: { nama: nama.trim(), undangan: k }, ...captcha(tok) } });
          setBusy(false);
          setUlang((n) => n + 1);
          if (error) {
            const m = error.message.toLowerCase();
            // ditolak penjaga pendaftaran di database: link baru saja dipakai/dicabut
            if (m.includes("database error")) {
              const st = await cekLink(k);
              if (st !== "ok") return setStatus(st);
            }
            return setMsg({
              t: pesanCaptcha(error, tok) ?? (m.includes("registered") || m.includes("exists")
                ? "Email ini sudah terdaftar. Silakan masuk, atau pakai Lupa kata sandi."
                : m.includes("rate") || error.status === 429
                  ? "Terlalu banyak pendaftaran dalam waktu dekat. Coba lagi sekitar 1 jam lagi."
                  : m.includes("password")
                    ? "Kata sandi terlalu lemah. Pakai minimal 8 karakter dengan campuran huruf dan angka."
                    : "Pendaftaran belum berhasil. Coba lagi sebentar."),
            });
          }
          if (data.session) return router.replace("/ringkasan");
          // Supabase tidak memberi tahu kalau email sudah ada (identitas kosong) demi keamanan
          if (data.user && !data.user.identities?.length) return setMsg({ t: "Email ini sudah terdaftar. Silakan masuk, atau pakai Lupa kata sandi." });
          setMsg({ t: `Hampir selesai! Kami kirim link konfirmasi ke ${email.trim()}. Buka email itu (cek juga folder Spam), lalu kamu langsung masuk ke dashboard.`, ok: true });
        }}
      >
        <Field label="Nama panggilan"><input id="daftar-nama" required autoComplete="name" className={inputCls} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. Feby" /></Field>
        <Field label="Email"><input id="daftar-email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <p className="-mt-1 text-[12px] text-ink-2">Pastikan emailnya benar: link konfirmasi dikirim ke sini, dan link daftar ini langsung terpakai.</p>
        <Field label="Kata sandi (minimal 8 karakter)"><PasswordInput id="daftar-sandi" required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
          <span>Saya setuju dengan <Link href="/syarat" className="font-semibold text-link">Syarat</Link> dan <Link href="/privasi" className="font-semibold text-link">Kebijakan privasi</Link>.</span>
        </label>
        <Turnstile onToken={setTok} ulang={ulang} />
        <button className={`${btnCls} w-full`} disabled={!supabaseReady || busy || !captchaSiap(tok, aktif) || !!msg?.ok}><Icon name="arrow" className="h-4 w-4 shrink-0" />{busy ? "Mendaftarkan…" : "Daftar"}</button>
      </form>
      <Msg text={msg?.t ?? null} ok={msg?.ok} />
      <p className="mt-4 text-center text-[13px] text-ink-2">Sudah punya akun? <Link href="/masuk" className="font-semibold text-link">Masuk</Link></p>
    </Box>
  );
}

/** Pengganti halaman daftar: akses didapat setelah membeli, lewat link daftar sekali pakai. */
export function AksesInfo() {
  return (
    <Box title="Dapatkan akses" sub="Akun dibuat lewat link khusus setelah pembelian, jadi tidak ada formulir daftar terbuka.">
      <ol className="space-y-3">
        {[
          ["Beli akses", SITE.beli ? "Lewat halaman lynk.id kami." : "Lewat halaman lynk.id kami. Linknya segera tersedia."],
          ["Terima link daftar", "Link khusus untukmu kami kirim lewat WhatsApp atau email, paling lambat 1×24 jam. Satu link untuk satu akun."],
          ["Buat akun", "Buka link itu, isi email dan kata sandi, lalu konfirmasi lewat email. Dashboard langsung terbuka."],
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
        <a href={SITE.beli} target="_blank" rel="noopener" className={`${btnCls} mt-5 w-full`}><Icon name="arrow" className="h-4 w-4 shrink-0" />Beli akses di lynk.id ↗</a>
      )}
      <p className="mt-4 text-center text-[13px] text-ink-2">Sudah beli? <Link href="/masuk" className="font-semibold text-link">Masuk</Link></p>
    </Box>
  );
}

export function LupaForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [tok, setTok] = useState("");
  const aktif = useCaptchaAktif();
  return (
    <Box title="Lupa kata sandi" sub="Kami kirim link untuk membuat kata sandi baru.">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await supabase()?.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/sandi-baru`, ...captcha(tok) });
          setSent(true);
        }}
      >
        <Field label="Email"><input id="lupa-email" type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Turnstile onToken={setTok} />
        <button className={`${btnCls} w-full`} disabled={!supabaseReady || !captchaSiap(tok, aktif)}><Icon name="send" className="h-4 w-4 shrink-0" />Kirim link</button>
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
        <button className={`${btnCls} w-full`} disabled={!supabaseReady}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan & masuk</button>
      </form>
      <Msg text={msg} />
    </Box>
  );
}
