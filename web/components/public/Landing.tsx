"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { StackedArea } from "../charts/StackedArea";
import { Cat } from "../ui/Brand";
import { CountUp } from "../ui/CountUp";
import { peaks, seriesByDay, totals } from "@/lib/data";
import { DEMO, withDataset } from "@/lib/dataset";
import { compact, num, pct, plus } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";

const FITUR = [
  { t: "Temuan yang tidak ada di TikTok Studio", d: "Jam unggah dan durasi yang terbukti menaikkan views, seberapa sering kontenmu tembus 2× median, topik penyumbang views terbesar, dan prediksi followers." },
  { t: "Semua platform, satu layar", d: "TikTok, Instagram, YouTube digabung dan dibandingkan per postingan. Peta penonton dunia sampai level kota." },
  { t: "Saran mingguan dari datamu", d: "Jam posting terbaik, durasi yang ditonton habis, topik yang paling disimpan, lengkap dengan angka buktinya." },
  { t: "Audiens yang jelas", d: "Umur, gender, kota, jam aktif, penonton baru vs kembali, followers vs bukan." },
  { t: "Tugas dan kalender konten", d: "Rencana → rekam → edit → terbit, tugas otomatis mundur dari tanggal terbit." },
  { t: "Invoice dan rate card", d: "PPh 21/23, gross-up, terbilang, tanda tangan, kwitansi, arsip. Rate card manual atau dihitung otomatis." },
  { t: "Hubungkan akun atau upload file", d: "Login resmi TikTok untuk sinkron otomatis, atau upload file ekspor dari TikTok Studio, Meta Business Suite, YouTube Studio." },
];
const TANYA = [
  ["Apa bedanya dengan TikTok Studio atau Instagram Insights?", "Insight bawaan menampilkan angka per platform dan per video. Di sini angka itu diolah jadi pola: jam unggah dan durasi yang benar-benar menaikkan views, topik yang paling menyumbang views, seberapa sering kontenmu tembus, perbandingan lintas platform, dan prediksi followers. Riwayatnya tersimpan di akunmu, dan angka yang sama langsung dipakai untuk rate card dan invoice."],
  ["Apakah perlu login akun TikTok atau Instagram?", "Tidak wajib. Kamu bisa menghubungkan akun lewat login resmi platform (kata sandimu tidak pernah kami lihat), atau cukup upload file ekspor insight."],
  ["Apakah brand bisa melihat dashboard saya?", "Tidak. Website ini khusus kreator. Invoice, laporan, dan rate card kamu unduh lalu kirim sendiri."],
  ["Data saya disimpan di mana?", "Di database yang hanya bisa diakses akunmu. Data penagih seperti NIK dan rekening hanya dipakai untuk invoice. Kamu bisa mengunduh atau menghapus semua data kapan saja."],
  ["Apakah pajaknya pasti benar?", "Hitungan PPh di invoice adalah perkiraan berdasarkan tarif umum. Untuk kasus khusus, cek ke konsultan pajak."],
  ["Bisa dibuka di HP?", "Bisa. Websitenya menyesuaikan layar HP, tidak perlu install aplikasi."],
];

export function Landing() {
  const reduce = useReducedMotion();
  const { line, pk, t } = useMemo(() => withDataset(DEMO, () => ({ line: seriesByDay(30, "all"), pk: peaks(30, "all", 1), t: totals(30, "all") })), []);
  const [open, setOpen] = useState<number | null>(0);

  return (
    <main>
      {/* Hero */}
      <section className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:pt-16">
        <div>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="font-display text-[40px] font-bold leading-[1.05] sm:text-[54px]">
            Semua angka kontenmu, satu dashboard.
          </motion.h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-4 max-w-lg text-[17px] text-on-page-2">
            Lihat performa TikTok, Instagram, dan YouTube, dapat saran mingguan yang jelas, atur jadwal konten, dan buat invoice brand dengan pajak yang benar.
          </motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-6 flex flex-wrap gap-3">
            <Link href="/daftar" className="rounded-xl bg-[var(--btn)] px-5 py-3 text-[15px] font-semibold text-[var(--on-btn)]">Daftar gratis</Link>
            <Link href="/ringkasan" className="rounded-xl border border-line bg-card px-5 py-3 text-[15px] font-semibold text-ink">Lihat demo</Link>
          </motion.div>
          <p className="mt-3 text-[13px] text-on-page-2">Gratis untuk 1 platform. Tanpa kartu kredit.</p>
        </div>
        <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, type: "spring", stiffness: 120, damping: 18 }} className="relative rounded-3xl border border-line bg-card p-4 text-ink shadow-sm sm:p-5">
          <div className="mb-3 grid grid-cols-3 gap-2">
            {[
              { l: "Views 30 hari", v: t.views, f: compact },
              { l: "Engagement", v: t.er, f: (n: number) => pct(n) },
              { l: "Followers baru", v: t.netFollowers, f: plus },
            ].map((k) => (
              <div key={k.l} className="rounded-2xl bg-hl-soft p-3">
                <p className="text-[11.5px] text-ink-2">{k.l}</p>
                <CountUp value={k.v} format={k.f} className="whitespace-nowrap text-[17px] font-bold sm:text-[20px]" />
              </div>
            ))}
          </div>
          <StackedArea
            height={220}
            ariaLabel="Contoh grafik views per hari"
            labels={line.labels}
            format={num}
            yFormat={compact}
            annotations={pk}
            series={line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))}
          />
          <p className="mt-2 text-[11.5px] text-ink-2">Contoh dengan data fiktif.</p>
          <Cat alive className="absolute -right-3 -top-6 h-12 w-14 text-accent" />
        </motion.div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="bg-hero py-14 text-on-hero">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h2 className="font-display max-w-2xl text-[32px] font-bold leading-tight sm:text-[40px]">Yang biasanya tersebar di 5 aplikasi, sekarang di satu tempat.</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FITUR.map((f, i) => (
              <motion.div key={f.t} initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ delay: i * 0.06 }} className="rounded-2xl border border-on-hero/20 p-5">
                <h3 className="text-[17px] font-semibold">{f.t}</h3>
                <p className="mt-1 text-[14px] opacity-85">{f.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Harga */}
      <section id="harga" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <h2 className="font-display text-[32px] font-bold sm:text-[40px]">Harga</h2>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {[
            { n: "Gratis", h: "Rp0", f: ["1 platform", "Ringkasan & postingan 30 hari", "3 invoice per bulan", "Bank ide 20 item"], cta: "Mulai gratis" },
            { n: "Pro", h: "Rp49.000/bulan", f: ["TikTok, Instagram, YouTube", "Saran mingguan", "Audiens & laporan lengkap", "Invoice, kwitansi, rate card tanpa batas", "Ekspor CSV untuk pajak"], cta: "Coba Pro" },
          ].map((p) => (
            <motion.div key={p.n} initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`rounded-3xl border-2 bg-card p-6 text-ink ${p.n === "Pro" ? "border-accent" : "border-line"}`}>
              <h3 className="font-display text-[26px] font-bold">{p.n}</h3>
              <p className="mt-1 text-[22px] font-bold">{p.h}</p>
              <ul className="mt-4 space-y-2 text-[15px]">
                {p.f.map((x) => (
                  <li key={x} className="flex gap-2"><span className="text-accent">✓</span>{x}</li>
                ))}
              </ul>
              <Link href="/daftar" className="mt-5 inline-block rounded-xl bg-[var(--btn)] px-5 py-2.5 text-[14px] font-semibold text-[var(--on-btn)]">{p.cta}</Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Tanya jawab */}
      <section id="tanya" className="mx-auto max-w-[860px] px-4 pb-16 sm:px-6">
        <h2 className="font-display text-[32px] font-bold sm:text-[40px]">Tanya jawab</h2>
        <ul className="mt-5 divide-y divide-line rounded-2xl border border-line bg-card text-ink">
          {TANYA.map(([q, a], i) => (
            <li key={q}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15.5px] font-semibold">
                {q}
                <motion.span animate={{ rotate: open === i ? 45 : 0 }} className="text-[20px] text-accent">+</motion.span>
              </button>
              <motion.div initial={false} animate={{ height: open === i ? "auto" : 0, opacity: open === i ? 1 : 0 }} className="overflow-hidden">
                <p className="px-5 pb-4 text-[15px] text-ink-2">{a}</p>
              </motion.div>
            </li>
          ))}
        </ul>
        <div className="mt-10 rounded-3xl bg-hero p-7 text-center text-on-hero">
          <Cat alive className="mx-auto h-12 w-14" />
          <h2 className="font-display mt-2 text-[28px] font-bold">Mulai rapikan kontenmu hari ini.</h2>
          <Link href="/daftar" className="mt-4 inline-block rounded-xl bg-card px-5 py-3 text-[15px] font-semibold text-ink">Daftar gratis</Link>
        </div>
      </section>
    </main>
  );
}
