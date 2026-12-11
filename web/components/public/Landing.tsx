"use client";

import { Icon } from "../ui/Icon";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion, type Transition } from "motion/react";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { StackedArea } from "../charts/StackedArea";
import { Cat } from "../ui/Brand";
import { CountUp } from "../ui/CountUp";
import { IlHarga, IlSambung, IlTren } from "../ui/Ilustrasi";
import { Coretan, Lambang, type JenisLambang } from "../ui/Lambang";
import { peaks, seriesByDay, totals } from "@/lib/data";
import { DEMO, withDataset } from "@/lib/dataset";
import { compact, num, pct, plus } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";

/* Semua warna memakai token tema (--hero, --c1..--c4, --card, --ink), jadi landing ikut palet yang dipilih
   pengguna di dashboard. Pengunjung baru melihat palet gamagerplis. */

const TANYA = [
  ["Apa bedanya dengan TikTok Studio atau Instagram Insights?", "Insight bawaan menampilkan angka per platform dan per video. Di sini angka itu diolah jadi pola: jam unggah dan durasi yang benar-benar menaikkan views, topik yang paling menyumbang views, seberapa sering kontenmu tembus, perbandingan lintas platform, dan prediksi followers. Angka yang sama langsung dipakai untuk rate card, invoice, dan laporan ke brand."],
  ["Apakah perlu login akun TikTok atau Instagram?", "Tidak wajib. Kamu bisa menghubungkan akun lewat login resmi platform (kata sandimu tidak pernah kami lihat), atau cukup upload file ekspor insight."],
  ["Bagaimana alur kerja sama brand dicatat?", "Setiap endorse punya alur sendiri di menu To-do list: kirim rate card, invoice, storyline, take konten, draft, posting, pelunasan, sampai kirim insight. Yang sedang menunggu balasan brand masuk kolom Followup brand, lengkap dengan catatan follow up."],
  ["Apakah brand bisa melihat dashboard saya?", "Tidak. Website ini khusus kreator. Invoice, laporan, dan rate card kamu unduh sebagai PDF lalu kirim sendiri."],
  ["Data saya disimpan di mana?", "Di database yang hanya bisa diakses akunmu. Data penagih seperti NIK dan rekening hanya dipakai untuk invoice. Kamu bisa mengunduh atau menghapus semua data kapan saja."],
  ["Bagaimana cara mendapatkan akses?", "Akses dibeli lewat lynk.id. Setelah pembayaran, undangan masuk dikirim ke email yang kamu pakai saat membeli. Tidak ada formulir daftar terpisah."],
  ["Bisa dibuka di HP?", "Bisa. Websitenya menyesuaikan layar HP, tidak perlu install aplikasi."],
];

const MARQUEE = ["Jam emas posting", "Peta penonton", "Rate card PDF", "Invoice + PPh 21", "Followup brand", "Kwitansi otomatis", "Saran mingguan", "Kalender konten", "Media kit", "Laporan kampanye", "Ide & tren hari ini", "Prediksi followers"];

/** Elemen yang melayang pelan naik-turun. */
function Melayang({ children, className = "", d = 0, jarak = 8, durasi = 4.5 }: { children: ReactNode; className?: string; d?: number; jarak?: number; durasi?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 20, scale: 0.94 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: [0, -jarak, 0] }}
      transition={reduce ? undefined : { opacity: { delay: 0.3 + d, duration: 0.5 }, scale: { delay: 0.3 + d, type: "spring", stiffness: 160, damping: 16 }, y: { delay: 0.3 + d, duration: durasi, repeat: Infinity, ease: "easeInOut" } }}
    >
      {children}
    </motion.div>
  );
}

/** Muncul saat discroll. */
function Muncul({ children, className = "", d = 0 }: { children: ReactNode; className?: string; d?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ delay: d, type: "spring", stiffness: 110, damping: 20 }}>
      {children}
    </motion.div>
  );
}

function Garis({ values, className = "", warna = "var(--c1)" }: { values: number[]; className?: string; warna?: string }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / Math.max(1, max - min)) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden>
      <motion.polyline points={pts} fill="none" stroke={warna} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 0.6, ease: "easeOut" }} />
    </svg>
  );
}

/* ---------- Hero ---------- */
function HeroVisual() {
  const { line, pk, t } = useMemo(() => withDataset(DEMO, () => ({ line: seriesByDay(30, "all"), pk: peaks(30, "all", 1), t: totals(30, "all") })), []);
  const naik = useMemo(() => line.labels.map((_, i) => line.series.reduce((a, s) => a + s.values[i], 0)).slice(-14), [line]);
  return (
    <div className="relative mx-auto w-full max-w-[620px] pb-10 pt-14 lg:pb-14">
      {/* gumpalan warna di belakang */}
      <motion.div aria-hidden className="absolute -right-10 top-4 h-64 w-64 rounded-full blur-3xl" style={{ background: "color-mix(in oklab, var(--c1) 45%, transparent)" }} animate={{ scale: [1, 1.12, 1], x: [0, -14, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className="absolute -left-6 bottom-0 h-56 w-56 rounded-full blur-3xl" style={{ background: "color-mix(in oklab, var(--c3) 40%, transparent)" }} animate={{ scale: [1.1, 1, 1.1], y: [0, -12, 0] }} transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }} />

      <Melayang jarak={4} durasi={6} className="relative rounded-[28px] border border-line bg-card p-4 text-ink shadow-[0_24px_60px_-28px_rgba(0,0,0,.35)] sm:p-5">
        <div className="mb-3 flex items-center justify-end gap-2 pr-12">
          <span className="flex gap-1">
            {["var(--c2)", "var(--c3)", "var(--c1)"].map((c) => (
              <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
            ))}
          </span>
          <span className="ml-1 text-[12px] font-semibold text-ink-2">Ringkasan · 30 hari</span>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-2">
          {[
            { l: "Views", v: t.views, f: compact },
            { l: "Engagement", v: t.er, f: (n: number) => pct(n) },
            { l: "Followers baru", v: t.netFollowers, f: plus },
          ].map((k) => (
            <div key={k.l} className="rounded-2xl bg-hl-soft p-2.5 sm:p-3">
              <p className="text-[11px] text-ink-2 sm:text-[11.5px]">{k.l}</p>
              <CountUp value={k.v} format={k.f} className="whitespace-nowrap text-[16px] font-bold sm:text-[20px]" />
            </div>
          ))}
        </div>
        <StackedArea
          height={190}
          ariaLabel="Contoh grafik views per hari"
          labels={line.labels}
          format={num}
          yFormat={compact}
          annotations={pk}
          series={line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))}
        />
        <p className="mt-1 text-[11px] text-ink-2">Contoh dengan data fiktif.</p>
        <Cat alive className="absolute -right-2 -top-7 h-12 w-14 text-link" />
      </Melayang>

      {/* kartu kecil melayang */}
      <Melayang d={0.25} jarak={10} durasi={5} className="absolute -left-1 top-0 w-[44%] max-w-[200px] rounded-2xl border border-line bg-card p-3 text-ink shadow-lg sm:-left-10">
        <p className="text-[11px] text-ink-2">Followers 14 hari</p>
        <p className="tnum text-[18px] font-bold">+{compact(Math.round(t.netFollowers / 2))}</p>
        <Garis values={naik} className="mt-1 h-8 w-full" />
      </Melayang>
      <Melayang d={0.45} jarak={9} durasi={5.6} className="absolute -bottom-2 left-2 flex items-center gap-2.5 rounded-2xl border border-line bg-card px-3 py-2.5 text-ink shadow-lg sm:-left-6 sm:bottom-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl text-[var(--on-hero)]" style={{ background: "var(--hero)" }}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 2" /></svg>
        </span>
        <span>
          <span className="block text-[11px] text-ink-2">Jam emas posting</span>
          <span className="block text-[14px] font-bold">19.00–21.00</span>
        </span>
      </Melayang>
      <Melayang d={0.65} jarak={11} durasi={6.2} className="absolute -bottom-6 right-0 w-[44%] max-w-[200px] rotate-[3deg] rounded-2xl border border-line bg-card p-3 text-ink shadow-lg sm:-right-8 sm:-bottom-6">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-2">Invoice</p>
        <p className="text-[12.5px] font-bold">Kopi Kerja</p>
        <div className="mt-1.5 space-y-1">
          <span className="block h-1.5 w-full rounded-full bg-[var(--grid)]" />
          <span className="block h-1.5 w-2/3 rounded-full bg-[var(--grid)]" />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="tnum text-[13px] font-bold">Rp975rb</span>
          <motion.span initial={{ scale: 2, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ delay: 1.6, type: "spring", stiffness: 260, damping: 14 }} className="rounded-md border-2 px-1.5 text-[10.5px] font-black tracking-wider" style={{ borderColor: "var(--c1)", color: "var(--c1)" }}>
            LUNAS
          </motion.span>
        </div>
      </Melayang>
    </div>
  );
}

/* ---------- Visual per fitur ---------- */
const JAM = Array.from({ length: 24 }, (_, h) => Math.round(18 + 60 * Math.exp(-((h - 20) ** 2) / 10) + 26 * Math.exp(-((h - 12) ** 2) / 6) + (h % 3) * 4));
function VisJam() {
  const max = Math.max(...JAM);
  const top = [...JAM].map((v, h) => [v, h]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
  return (
    <div>
      <div className="flex h-40 items-end gap-[3px]">
        {JAM.map((v, h) => (
          <motion.span
            key={h}
            className="flex-1 rounded-t-[4px]"
            style={{ background: top.includes(h) ? "var(--c1)" : "color-mix(in oklab, var(--c1) 38%, var(--card))", transformOrigin: "bottom" }}
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ delay: h * 0.03, type: "spring", stiffness: 140, damping: 16 }}
          >
            <span className="block w-full" style={{ height: `${(v / max) * 160}px` }} />
          </motion.span>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] text-ink-2">
        {["00", "06", "12", "18", "23"].map((x) => <span key={x}>{x}</span>)}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[
          ["Video 21–34 detik", "1,9× median views"],
          ["Topik rate card", "2,4× median views"],
        ].map(([a, b], i) => (
          <motion.div key={a} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.8 + i * 0.15 }} className="rounded-xl bg-hl-soft px-3 py-2">
            <p className="text-[12.5px] font-bold">{a}</p>
            <p className="text-[11.5px] text-ink-2">{b}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function VisAudiens() {
  const umur = [["18–24", 46], ["25–34", 31], ["35–44", 13], ["45+", 10]] as const;
  const kota = [["Jakarta", 21], ["Surabaya", 9], ["Bandung", 8]] as const;
  const R = 42;
  const K = 2 * Math.PI * R;
  return (
    <div className="grid grid-cols-[120px_1fr] items-center gap-4 sm:grid-cols-[150px_1fr]">
      <div className="relative">
        <svg viewBox="0 0 100 100" className="w-full -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--grid)" strokeWidth="12" />
          <motion.circle cx="50" cy="50" r={R} fill="none" stroke="var(--c1)" strokeWidth="12" strokeLinecap="round" strokeDasharray={K} initial={{ strokeDashoffset: K }} whileInView={{ strokeDashoffset: K * (1 - 0.66) }} viewport={{ once: true }} transition={{ duration: 1.2, ease: "easeOut" }} />
          <motion.circle cx="50" cy="50" r={R} fill="none" stroke="var(--c2)" strokeWidth="12" strokeLinecap="round" strokeDasharray={K} style={{ rotate: 0.68 * 360, transformOrigin: "50px 50px" }} initial={{ strokeDashoffset: K }} whileInView={{ strokeDashoffset: K * (1 - 0.3) }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.5, ease: "easeOut" }} />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <span>
            <span className="tnum block text-[22px] font-bold leading-none">66%</span>
            <span className="text-[10.5px] text-ink-2">perempuan</span>
          </span>
        </div>
      </div>
      <div className="space-y-1.5">
        {umur.map(([l, v], i) => (
          <div key={l} className="flex items-center gap-2 text-[12px]">
            <span className="w-11 shrink-0 text-ink-2">{l}</span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-hl-soft">
              <motion.span className="block h-full rounded-full" style={{ background: i === 0 ? "var(--c1)" : "color-mix(in oklab, var(--c1) 45%, var(--card))" }} initial={{ width: 0 }} whileInView={{ width: `${v * 2}%` }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.1, duration: 0.7 }} />
            </span>
            <span className="tnum w-8 text-right font-semibold">{v}%</span>
          </div>
        ))}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {kota.map(([k, v], i) => (
            <motion.span key={k} initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.9 + i * 0.12, type: "spring", stiffness: 260, damping: 16 }} className="rounded-full border border-line px-2.5 py-1 text-[11.5px]">
              📍 {k} <b className="tnum">{v}%</b>
            </motion.span>
          ))}
        </div>
      </div>
    </div>
  );
}

const ALUR_DEMO = ["Rate card", "Invoice", "Storyline", "Draft", "Posting", "Lunas", "Insight"];
const KOL_DEMO = [
  { n: "Hari ini", c: "#e5484d" },
  { n: "Followup brand", c: "#f5b100" },
  { n: "Beres", c: "#30a46c" },
];
function VisAlur() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(2);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % ALUR_DEMO.length), 1700);
    return () => clearInterval(t);
  }, [reduce]);
  // kartu bergerak: dikerjakan → dikirim ke brand (followup) → beres
  const kol = i >= ALUR_DEMO.length - 1 ? 2 : i % 2 === 1 ? 1 : 0;
  return (
    <div>
      <div className="relative mb-5">
        <div className="absolute left-3 right-3 top-3 h-1 rounded-full bg-[var(--grid)]" />
        <motion.div className="absolute left-3 top-3 h-1 rounded-full bg-[var(--c1)]" animate={{ width: `calc((100% - 24px) * ${i / (ALUR_DEMO.length - 1)})` }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />
        <ol className="relative flex justify-between">
          {ALUR_DEMO.map((s, j) => (
            <li key={s} className="flex w-0 flex-1 flex-col items-center gap-1">
              <motion.span
                className="grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] font-bold"
                animate={{ background: j <= i ? "var(--c1)" : "var(--card)", borderColor: j <= i ? "var(--c1)" : "var(--line)", color: j <= i ? "var(--on-c1)" : "var(--ink-2)", scale: j === i ? 1.18 : 1 }}
              >
                {j < i ? "✓" : j + 1}
              </motion.span>
              <span className={`text-center text-[10px] leading-tight sm:text-[11px] ${j === i ? "font-bold text-ink" : "text-ink-2"}`}>{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <LayoutGroup>
        <div className="grid grid-cols-3 gap-2">
          {KOL_DEMO.map((k, j) => (
            <div key={k.n} className="min-h-[118px] rounded-xl border-t-4 p-1.5" style={{ borderTopColor: k.c, background: `color-mix(in oklab, ${k.c} 12%, var(--card))` }}>
              <p className="mb-1.5 px-0.5 text-[10.5px] font-bold sm:text-[11.5px]">{k.n}</p>
              {j === kol && (
                <motion.div layoutId="kartu-demo" transition={{ type: "spring", stiffness: 260, damping: 26 }} className="rounded-lg border border-line bg-card p-1.5 shadow-sm">
                  <p className="text-[11px] font-semibold leading-tight">Reels Kopi Kerja</p>
                  <AnimatePresence mode="wait">
                    <motion.p key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-0.5 text-[10px] text-ink-2">
                      {kol === 1 ? `Tunggu approval ${ALUR_DEMO[i].toLowerCase()}` : kol === 2 ? "Semua beres ✓" : ALUR_DEMO[i]}
                    </motion.p>
                  </AnimatePresence>
                </motion.div>
              )}
              {j === 0 && <div className="mt-1.5 rounded-lg border border-line bg-card p-1.5 opacity-70"><p className="text-[11px] font-semibold leading-tight">Tips hook 3 detik</p><p className="text-[10px] text-ink-2">Edit</p></div>}
            </div>
          ))}
        </div>
      </LayoutGroup>
    </div>
  );
}

function VisInvoice() {
  return (
    <div className="relative mx-auto max-w-[340px] rotate-[-1.5deg] rounded-xl border border-line bg-card p-4 shadow-[0_18px_40px_-24px_rgba(0,0,0,.4)]">
      <div className="flex items-start justify-between">
        <p className="font-display text-[20px] font-black">INVOICE</p>
        <p className="text-right text-[10px] text-ink-2">INV/2026/12/003<br />Jatuh tempo 8 Des</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-[10.5px]">
        <div><p className="text-ink-2">DARI</p><p className="font-bold">NAMA KAMU</p><p className="text-ink-2">@akunmu</p></div>
        <div className="text-right"><p className="text-ink-2">DITAGIHKAN KE</p><p className="font-bold">Brand partner</p></div>
      </div>
      <div className="mt-3 rounded-md px-2 py-1 text-[10px] font-bold text-[var(--on-hero)]" style={{ background: "var(--hero)" }}>Deskripsi · Qty · Jumlah</div>
      {[["Reels Instagram", "1.200.000"], ["Mirroring TikTok", "300.000"]].map(([a, b], i) => (
        <motion.div key={a} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.15 }} className="flex justify-between border-b border-line px-2 py-1.5 text-[11px]">
          <span>{a}</span><span className="tnum">{b}</span>
        </motion.div>
      ))}
      <div className="mt-2 space-y-0.5 text-[10.5px]">
        <p className="flex justify-between text-ink-2"><span>PPh 21 2,5% dipotong</span><span className="tnum">−37.500</span></p>
        <p className="flex justify-between text-[13px] font-bold"><span>Total net</span><span className="tnum">Rp1.462.500</span></p>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <div className="text-[10px] text-ink-2"><p>TRANSFER KE</p><p className="font-semibold text-ink">BCA 123 000 7890</p></div>
        <svg viewBox="0 0 90 34" className="h-9 w-24" aria-hidden>
          <motion.path d="M4 24c8-14 14-18 16-10s-6 14 2 10 10-18 16-14-4 16 4 12 12-10 18-6 10 4 26-2" fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 0.6, duration: 1.2, ease: "easeInOut" }} />
        </svg>
      </div>
      <motion.span initial={{ scale: 2.4, opacity: 0, rotate: -30 }} whileInView={{ scale: 1, opacity: 1, rotate: -14 }} viewport={{ once: true }} transition={{ delay: 1.6, type: "spring", stiffness: 240, damping: 12 }} className="absolute right-6 top-1/2 rounded-lg border-[3px] px-2.5 py-0.5 text-[18px] font-black tracking-[0.2em]" style={{ borderColor: "var(--c1)", color: "var(--c1)" }}>
        LUNAS
      </motion.span>
    </div>
  );
}

function VisSaran() {
  const saran = [
    { t: "Posting jam 19.00 hari Jumat", d: "Views rata-rata 1,8× dibanding jam lain" },
    { t: "Tutup caption dengan pertanyaan", d: "Komentar per views 2,1× lebih banyak" },
    { t: "Lanjutkan seri rate card", d: "3 dari 5 postingan terbaikmu dari seri ini" },
  ];
  return (
    <ul className="space-y-2.5">
      {saran.map((s, i) => (
        <motion.li key={s.t} initial={{ opacity: 0, x: 24, scale: 0.96 }} whileInView={{ opacity: 1, x: 0, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.25, type: "spring", stiffness: 160, damping: 18 }} className="flex gap-3 rounded-2xl border border-line bg-card p-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[13px] font-bold" style={{ background: ["var(--c1)", "var(--c3)", "var(--c2)"][i], color: "var(--on-c1)" }}>{i + 1}</span>
          <span>
            <span className="block text-[13.5px] font-semibold">{s.t}</span>
            <span className="block text-[12px] text-ink-2">{s.d}</span>
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

const FITUR: { j: JenisLambang; label: string; t: string; d: string; poin: string[]; vis: ReactNode }[] = [
  { j: "ringkasan", label: "Analitik", t: "Temuan yang tidak ada di TikTok Studio", d: "Angka dari semua platform diolah jadi pola yang bisa langsung dipakai, bukan sekadar daftar views.", poin: ["Jam unggah & durasi yang terbukti menaikkan views", "Seberapa sering kontenmu tembus 2× median", "Prediksi followers bulan depan"], vis: <VisJam /> },
  { j: "audiens", label: "Audiens", t: "Kenali siapa yang menonton", d: "Umur, gender, kota, jam aktif, penonton baru vs kembali, sampai peta penonton dunia.", poin: ["Peta sampai level kota", "Jam aktif followers vs jam kamu posting", "Followers vs bukan followers"], vis: <VisAudiens /> },
  { j: "tugas", label: "To-do list & endorse", t: "Dari brand chat di WA sampai insight terkirim", d: "Setiap endorse punya alurnya sendiri. Yang sedang menunggu balasan brand rapi di kolom Followup brand.", poin: ["Rate card → invoice → storyline → draft → posting → pelunasan", "Catatan follow up di tiap tugas", "Link postingan langsung terhubung ke angka views"], vis: <VisAlur /> },
  { j: "cuan", label: "Endorsement", t: "Invoice, rate card, dan kwitansi sekali klik", d: "Pajak dihitung otomatis, tanda tangan tersimpan, dan PDF langsung terunduh siap dikirim ke brand.", poin: ["PPh 21/23 dan gross-up", "Status lunas, telat, dan uang yang akan masuk", "Rate card dengan paket bundling"], vis: <VisInvoice /> },
  { j: "saran", label: "Saran mingguan", t: "Tahu harus bikin apa minggu ini", d: "Saran dari datamu sendiri, lengkap dengan angka buktinya. Bisa langsung jadi tugas.", poin: ["Jam posting, durasi, topik", "Ide & tren hari ini", "Satu klik jadi rencana konten"], vis: <VisSaran /> },
];

const LANGKAH = [
  { n: 1, t: "Hubungkan akun", d: "Login resmi TikTok/Instagram atau upload file ekspor insight.", il: <IlSambung className="h-24 w-auto" /> },
  { n: 2, t: "Lihat polanya", d: "Dashboard merangkum angka jadi temuan, saran, dan grafik yang mudah dibaca.", il: <IlTren className="h-24 w-auto" /> },
  { n: 3, t: "Kerjakan & tagih", d: "Atur tugas endorse, follow up brand, lalu kirim invoice dan laporan.", il: <IlHarga className="h-24 w-auto" /> },
];

export function Landing() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<number | null>(0);
  const muncul = (d: number): { initial: false | { opacity: number; y: number }; animate: { opacity: number; y: number }; transition: Transition } => ({ initial: reduce ? false : { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: d } });

  return (
    <main className="overflow-x-clip">
      {/* Hero */}
      <section className="latar-atas mx-auto grid max-w-[1200px] items-center gap-6 px-4 pb-10 pt-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10 lg:pt-16">
        <div>
          <motion.p {...muncul(0)} className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-[12.5px] font-semibold text-ink">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--c1)] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--c1)]" /></span>
            Dashboard khusus kreator Indonesia
          </motion.p>
          <motion.h1 {...muncul(0.05)} className="font-display text-[40px] font-bold leading-[1.04] sm:text-[58px]">
            Semua angka kontenmu,{" "}
            <span className="relative inline-block">
              satu dashboard.
              <Coretan className="absolute -bottom-2 left-0 h-3 w-full" />
            </span>
          </motion.h1>
          <motion.p {...muncul(0.12)} className="mt-5 max-w-lg text-[17px] leading-relaxed text-on-page-2">
            Performa TikTok, Instagram, dan YouTube, saran mingguan yang jelas, alur kerja sama brand, sampai invoice dengan pajak yang benar. Semua di satu tempat.
          </motion.p>
          <motion.div {...muncul(0.2)} className="mt-7 flex flex-wrap items-center gap-3">
            <a href={SITE.beli || "/masuk"} {...(SITE.beli ? { target: "_blank", rel: "noopener" } : {})} className="group inline-flex items-center gap-2 rounded-xl bg-[var(--btn)] px-5 py-3 text-[15px] font-semibold text-[var(--on-btn)] shadow-[0_10px_24px_-12px_var(--btn)] transition hover:-translate-y-0.5">
              {SITE.beli ? "Dapatkan akses" : "Masuk"}
              <span className="transition group-hover:translate-x-0.5"><Icon name="arrow" className="h-4 w-4" /></span>
            </a>
            <a href="#fitur" className="rounded-xl border border-line bg-card px-5 py-3 text-[15px] font-semibold text-ink transition hover:-translate-y-0.5">Lihat fiturnya</a>
          </motion.div>
          <motion.div {...muncul(0.3)} className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-on-page-2">
            {["TikTok · Instagram · YouTube", "Data aman di akunmu", "Bisa dari HP"].map((x) => (
              <span key={x} className="flex items-center gap-1.5"><span className="text-[var(--c1)]">✓</span>{x}</span>
            ))}
          </motion.div>
        </div>
        <HeroVisual />
      </section>

      {/* pita kata kunci bergerak */}
      <section aria-label="Yang bisa dilakukan" className="border-y border-line bg-card py-3 text-ink">
        <div className="relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <motion.div className="flex shrink-0 gap-3 pr-3" animate={reduce ? undefined : { x: ["0%", "-50%"] }} transition={{ duration: 38, repeat: Infinity, ease: "linear" }}>
            {[...MARQUEE, ...MARQUEE].map((m, i) => (
              <span key={i} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-hl-soft px-3.5 py-1.5 text-[13px] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)"][i % 4] }} />
                {m}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* angka singkat */}
      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { v: 5, s: " → 1", l: "aplikasi jadi satu dashboard" },
            { v: 3, s: " platform", l: "TikTok, Instagram, YouTube" },
            { v: 10, s: " langkah", l: "alur endorse sampai insight" },
            { v: 1, s: " klik", l: "invoice & rate card jadi PDF" },
          ].map((k, i) => (
            <Muncul key={k.l} d={i * 0.08} className="rounded-3xl border border-line bg-card p-5 text-ink">
              <p className="font-display text-[34px] font-bold leading-none sm:text-[42px]">
                <CountUp value={k.v} format={(n) => `${Math.round(n)}`} />
                <span className="text-[0.6em] text-[var(--c1)]">{k.s}</span>
              </p>
              <p className="mt-2 text-[13.5px] text-ink-2">{k.l}</p>
            </Muncul>
          ))}
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="scroll-mt-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <Muncul className="max-w-2xl">
            <h2 className="font-display text-[32px] font-bold leading-tight sm:text-[44px]">Yang biasanya tersebar di 5 aplikasi, sekarang di satu tempat.</h2>
            <p className="mt-3 text-[16px] text-on-page-2">Dari baca angka, merencanakan konten, mengurus brand, sampai menagih bayaran.</p>
          </Muncul>
          <div className="mt-10 space-y-6 sm:space-y-8">
            {FITUR.map((f, i) => (
              <div key={f.t} className={`grid items-center gap-6 rounded-[32px] border border-line bg-card p-5 text-ink sm:p-8 lg:grid-cols-2 lg:gap-12 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
                <Muncul>
                  <span className="mb-4 inline-flex items-center gap-2.5 rounded-full bg-hl-soft py-1 pl-1 pr-3 text-[12.5px] font-bold">
                    <Lambang j={f.j} className="h-8 w-8 !rounded-xl !border-[1.5px] !shadow-[2px_2px_0_var(--il-c)]" />
                    {f.label}
                  </span>
                  <h3 className="font-display text-[26px] font-bold leading-tight sm:text-[32px]">{f.t}</h3>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{f.d}</p>
                  <ul className="mt-5 space-y-2.5">
                    {f.poin.map((p) => (
                      <li key={p} className="flex gap-2.5 text-[14.5px]">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold" style={{ background: "color-mix(in oklab, var(--c1) 22%, var(--card))", color: "var(--ink)" }}>✓</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </Muncul>
                <Muncul d={0.1}>
                  <div className="rounded-3xl p-4 sm:p-5" style={{ background: "color-mix(in oklab, var(--hero) 7%, var(--page))" }}>{f.vis}</div>
                </Muncul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cara kerja */}
      <section id="cara" className="scroll-mt-20 mt-16 bg-hero py-16 text-on-hero">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <Muncul>
            <h2 className="font-display max-w-2xl text-[32px] font-bold leading-tight sm:text-[44px]">Mulai dalam 3 langkah.</h2>
          </Muncul>
          <div className="relative mt-10 grid gap-4 md:grid-cols-3">
            <svg aria-hidden className="absolute left-[16%] right-[16%] top-14 hidden h-6 md:block" viewBox="0 0 600 20" preserveAspectRatio="none">
              <motion.path d="M0 10 C 100 -6, 200 26, 300 10 S 500 -6, 600 10" fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="6 8" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4 }} />
            </svg>
            {LANGKAH.map((l, i) => (
              <Muncul key={l.n} d={i * 0.15} className="relative rounded-3xl bg-card p-6 text-ink">
                <div className="flex items-start justify-between">
                  <span className="font-display grid h-11 w-11 place-items-center rounded-2xl text-[20px] font-bold" style={{ background: "var(--hero)", color: "var(--on-hero)" }}>{l.n}</span>
                  {l.il}
                </div>
                <h3 className="mt-3 text-[19px] font-bold">{l.t}</h3>
                <p className="mt-1 text-[14.5px] text-ink-2">{l.d}</p>
              </Muncul>
            ))}
          </div>
          <Muncul d={0.2} className="mt-12 flex flex-col items-center gap-4 text-center">
            <Cat alive className="h-14 w-16" />
            <p className="font-display max-w-3xl text-[24px] font-bold leading-snug sm:text-[32px]">“Kamu fokus bikin konten. Angka, jadwal, dan tagihan biar dashboard yang rapikan.”</p>
          </Muncul>
        </div>
      </section>

      {/* Tanya jawab */}
      <section id="tanya" className="mx-auto max-w-[860px] scroll-mt-20 px-4 pb-16 pt-16 sm:px-6">
        <Muncul>
          <h2 className="font-display text-[32px] font-bold sm:text-[44px]">Tanya jawab</h2>
        </Muncul>
        <ul className="mt-6 divide-y divide-line rounded-3xl border border-line bg-card text-ink">
          {TANYA.map(([q, a], i) => (
            <li key={q}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15.5px] font-semibold">
                {q}
                <motion.span animate={{ rotate: open === i ? 45 : 0 }} className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-hl-soft text-[18px] text-link">+</motion.span>
              </button>
              <motion.div initial={false} animate={{ height: open === i ? "auto" : 0, opacity: open === i ? 1 : 0 }} className="overflow-hidden">
                <p className="px-5 pb-4 text-[15px] leading-relaxed text-ink-2">{a}</p>
              </motion.div>
            </li>
          ))}
        </ul>
        <Muncul className="relative mt-12 overflow-hidden rounded-[32px] bg-hero p-8 text-center text-on-hero sm:p-12">
          <motion.div aria-hidden className="absolute -left-10 -top-10 h-40 w-40 rounded-full blur-2xl" style={{ background: "color-mix(in oklab, var(--c1) 55%, transparent)" }} animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 7, repeat: Infinity }} />
          <motion.div aria-hidden className="absolute -bottom-12 -right-6 h-44 w-44 rounded-full blur-2xl" style={{ background: "color-mix(in oklab, var(--c3) 50%, transparent)" }} animate={{ scale: [1.2, 1, 1.2] }} transition={{ duration: 8, repeat: Infinity }} />
          <div className="relative">
            <Cat alive className="mx-auto h-12 w-14" />
            <h2 className="font-display mt-3 text-[28px] font-bold leading-tight sm:text-[38px]">Mulai rapikan kontenmu hari ini.</h2>
            <p className="mx-auto mt-2 max-w-md text-[15px] opacity-85">{SITE.beli ? "Beli akses lewat lynk.id, lalu masuk dengan email yang sama." : "Sudah punya akses? Masuk dengan email atau Google."}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {SITE.beli && <a href={SITE.beli} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl bg-card px-6 py-3 text-[15px] font-semibold text-ink transition hover:-translate-y-0.5">Dapatkan akses →</a>}
              <Link href={SITE.beli ? "/masuk" : "/daftar"} className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-[15px] font-semibold transition hover:-translate-y-0.5 ${SITE.beli ? "border border-current/30" : "bg-card text-ink"}`}>{SITE.beli ? "Masuk" : "Cara dapat akses →"}</Link>
            </div>
          </div>
        </Muncul>
      </section>
    </main>
  );
}
