"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Toast, btnCls, inputCls } from "../ui/Modal";
import { nadaTopik } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import type { Saran, TrenItem } from "@/app/api/tren/route";
import { addDays, TODAY } from "@/lib/cuan";
import { sum } from "@/lib/data";
import { DS } from "@/lib/dataset";
import { useAuth } from "@/lib/auth";
import { useData } from "@/lib/data-context";
import { compact } from "@/lib/format";
import { isoRel } from "@/lib/hari";
import { momenMendatang, sisaHari, type JenisMomen } from "@/lib/momen";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { uid, useLocal } from "@/lib/store";
import { polaJudul, rumusHook } from "@/lib/strategi";
import { checklistAwal, KONTEN, type Konten } from "@/lib/tugas";
import type { Platform } from "@/lib/types";

type Prioritas = "Tinggi" | "Sedang" | "Rendah";
type Sumber = "Manual" | "Tren" | "Pencarian" | "Momen" | "Dari datamu";
interface Ide {
  id: string;
  text: string;
  platform: Platform;
  prioritas: Prioritas;
  sumber: string;
  pilar?: string;
  dibuat?: string; // YYYY-MM-DD
  tgl?: string; // tanggal momen yang dituju
}
type Tab = "tren" | "cari" | "momen" | "bank";

const SUMBER: Record<Sumber, { warna: string; ikon: string }> = {
  Manual: { warna: "var(--c4)", ikon: "✎" },
  Tren: { warna: "#f97316", ikon: "↗" },
  Pencarian: { warna: "#2563eb", ikon: "⌕" },
  Momen: { warna: "#db2777", ikon: "◷" },
  "Dari datamu": { warna: "var(--c1)", ikon: "✦" },
};
const sumberOf = (s: string): Sumber => (s in SUMBER ? (s as Sumber) : s === "Saran AI" || s.startsWith("Dari") ? "Dari datamu" : "Manual");
const WARNA_MOMEN: Record<JenisMomen, string> = { "Hari besar": "#db2777", Belanja: "#f97316", Musiman: "#7c3aed", Gajian: "#059669" };

const IDE_AWAL = (): Ide[] => [
  { id: "i1", text: "Rate card untuk 1.000 followers: segini wajarnya", platform: "tiktok", prioritas: "Tinggi", sumber: "Pencarian", pilar: "Rate card & nego", dibuat: isoRel(-1) },
  { id: "i2", text: "Rekap konten terbaik 2026 dalam 30 detik", platform: "instagram", prioritas: "Tinggi", sumber: "Momen", pilar: "Day in my life", dibuat: isoRel(-2), tgl: `${TODAY.slice(0, 4)}-12-31` },
  { id: "i3", text: "3 kesalahan pitching ke brand (dan contoh email yang benar)", platform: "tiktok", prioritas: "Sedang", sumber: "Dari datamu", pilar: "Brand deal BTS", dibuat: isoRel(-3) },
  { id: "i4", text: "Wishlist gear kreator di Harbolnas 12.12", platform: "instagram", prioritas: "Sedang", sumber: "Momen", pilar: "Gear & setup", dibuat: isoRel(-4), tgl: `${TODAY.slice(0, 4)}-12-12` },
  { id: "i5", text: "Template edit 10 menit buat video review", platform: "tiktok", prioritas: "Rendah", sumber: "Manual", pilar: "Tips editing", dibuat: isoRel(-6) },
];

/** Kata yang menandakan tren relevan untuk kreator; ditambah kata dari topik postinganmu. */
const KATA_KREATOR = ["kreator", "creator", "konten", "tiktok", "instagram", "youtube", "influencer", "endorse", "viral", "brand", "ai", "openai", "chatgpt", "gemini", "capcut", "kamera", "iphone", "promo", "diskon", "shopee", "tokopedia", "gajian", "umkm", "harbolnas", "selebgram", "podcast", "live"];

const lalu = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`;
};
const hariLalu = (iso?: string) => {
  if (!iso) return "";
  const d = Math.round((Date.parse(TODAY) - Date.parse(iso)) / 86400000);
  return d <= 0 ? "hari ini" : d === 1 ? "kemarin" : `${d} hari lalu`;
};
const kapital = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const tglPendek = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][d.getUTCMonth()]}`;
};

function Api({ level }: { level: number }) {
  return (
    <span className="flex" aria-hidden>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 16 16" className="-ml-0.5 h-3.5 w-3.5 first:ml-0" style={{ opacity: i < level ? 1 : 0.22 }}>
          <path d="M8 1.5c.4 2.2 2.6 3.4 3.6 5.4 1.2 2.4.3 6.6-3.6 7.6-3.9-1-4.8-4.6-3.7-6.9.5 1 1.2 1.5 1.9 1.6C5.7 6.7 6.8 3.7 8 1.5Z" fill="#f97316" />
        </svg>
      ))}
    </span>
  );
}
function Cari({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

/* ---------- Ambil tren ---------- */
function useTren() {
  const [st, setSt] = useState<{ status: "muat" | "ok" | "gagal"; tren: TrenItem[]; diambil?: string }>({ status: "muat", tren: [] });
  const muat = useCallback(async () => {
    setSt((x) => ({ ...x, status: "muat" }));
    try {
      const r = await fetch("/api/tren");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSt({ status: "ok", tren: j.tren, diambil: j.diambil });
    } catch {
      setSt((x) => ({ ...x, status: "gagal" }));
    }
  }, []);
  useEffect(() => {
    muat();
  }, [muat]);
  return { ...st, muat };
}

export function IdeView() {
  const [tab, setTab] = useState<Tab>("tren");
  const { demo } = useAuth();
  const { ds } = useData();
  const { platform: pf } = usePrefs();
  const reduce = useReducedMotion();
  const [ide, setIde] = useLocal<Ide[]>("ide", demo ? IDE_AWAL() : []);
  const [, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };
  const tren = useTren();
  const platformAwal: Platform = pf === "instagram" ? "instagram" : "tiktok";

  // topik dari postingan: dipakai untuk pilar, pencarian cepat, dan menilai tren yang cocok
  const topik = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const p of DS.posts) if (p.topic && p.topic !== "Tanpa hashtag") m.set(p.topic, [...(m.get(p.topic) ?? []), p.views]);
    return [...m.entries()].map(([t, v]) => ({ t, n: v.length, rata: sum(v, (x) => x) / v.length })).sort((a, b) => b.rata - a.rata);
  }, [ds]);
  const pilarList = useMemo(() => Array.from(new Set([...topik.map((t) => t.t), ...ide.map((i) => i.pilar).filter(Boolean)] as string[])).slice(0, 10), [topik, ide]);
  const kataNiche = useMemo(
    () => [...KATA_KREATOR, ...topik.flatMap((t) => t.t.toLowerCase().replace(/[#&]/g, " ").split(/\s+/)).filter((w) => w.length > 4)],
    [topik],
  );
  const cocok = (t: TrenItem) => {
    const kata = new Set([t.judul, ...t.berita.map((b) => b.judul)].join(" ").toLowerCase().split(/[^a-z0-9]+/));
    return kataNiche.some((k) => kata.has(k));
  };
  const momen = useMemo(() => momenMendatang(75), []);

  const tambah = (text: string, sumber: Sumber, extra: Partial<Ide> = {}) => {
    const t = text.trim();
    if (!t) return;
    if (ide.some((i) => i.text.toLowerCase() === t.toLowerCase())) return flash("Ide ini sudah ada di Bank ide");
    setIde((l) => [{ id: uid(), text: t, platform: platformAwal, prioritas: "Sedang", sumber, dibuat: TODAY, ...extra }, ...l]);
    flash("Masuk ke Bank ide");
  };
  const ada = (t: string) => ide.some((i) => i.text.toLowerCase() === t.trim().toLowerCase());
  const jadwalkan = (i: Ide) => {
    const date = i.tgl && i.tgl > TODAY ? addDays(i.tgl, -1) : addDays(TODAY, 5);
    const format = i.platform === "instagram" ? "Reels" : "Video";
    setKonten((l) => [...l, { id: uid(), title: i.text, platform: i.platform, date, stage: 0, format, pilar: i.pilar, prioritas: i.prioritas === "Tinggi" ? "tinggi" : i.prioritas === "Rendah" ? "rendah" : "sedang", checklist: checklistAwal(format) }]);
    setIde((l) => l.filter((x) => x.id !== i.id));
    flash(`Masuk ke To-do list, terbit ${tglPendek(date)}`);
  };

  const trenUrut = useMemo(() => [...tren.tren].sort((a, b) => Number(cocok(b)) - Number(cocok(a)) || b.angka - a.angka), [tren.tren, kataNiche]); // eslint-disable-line react-hooks/exhaustive-deps
  const momenDekat = momen.find((m) => m.jenis !== "Gajian");

  return (
    <>
      <PageHeader title="Ide & Tren" sub="Tren yang sedang dicari orang Indonesia, kata kunci yang diketik di Google dan YouTube, momen yang akan datang, dan bank ide kontenmu." />

      {/* Pita utama: tren teratas + ringkasan */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mb-4 overflow-hidden rounded-3xl bg-hero p-4 text-on-hero sm:p-5"
      >
        <svg aria-hidden viewBox="0 0 400 200" className="pointer-events-none absolute -right-10 -top-6 h-[220px] w-[440px] opacity-25">
          {[0, 1, 2, 3].map((i) => (
            <motion.path
              key={i}
              d={`M0 ${150 - i * 26} C 80 ${110 - i * 26}, 160 ${190 - i * 26}, 240 ${120 - i * 26} S 360 ${70 - i * 20}, 400 ${90 - i * 24}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.6, delay: i * 0.15, ease: "easeOut" }}
            />
          ))}
        </svg>
        <div className="relative grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide opacity-80">
              <span className="relative flex h-2.5 w-2.5">
                {!reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff5a5f] opacity-75" />}
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff5a5f]" />
              </span>
              Lagi ramai di Google Indonesia
            </p>
            <AnimatePresence mode="wait">
              <motion.p
                key={trenUrut[0]?.judul ?? tren.status}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-display mt-1 text-[28px] font-bold leading-tight sm:text-[36px]"
              >
                {tren.status === "muat" ? "Mengambil tren…" : trenUrut[0] ? kapital(trenUrut[0].judul) : "Tren belum bisa diambil"}
              </motion.p>
            </AnimatePresence>
            {trenUrut.length > 1 && (
              <p className="mt-1 text-[13px] opacity-85">
                Juga naik: {trenUrut.slice(1, 4).map((t) => kapital(t.judul)).join(" · ")}
              </p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { l: "Tren hari ini", v: String(tren.tren.length || "–"), on: () => setTab("tren") },
              { l: momenDekat ? `${momenDekat.nama}` : "Momen terdekat", v: momenDekat ? (sisaHari(momenDekat.tgl) === 0 ? "Hari ini" : `H-${sisaHari(momenDekat.tgl)}`) : "–", on: () => setTab("momen") },
              { l: "Bank ide", v: String(ide.length), on: () => setTab("bank") },
            ].map((k) => (
              <button key={k.l} onClick={k.on} className="rounded-2xl relative bg-[color-mix(in_oklab,var(--on-hero)_12%,var(--hero))] p-2.5 text-left transition hover:bg-[color-mix(in_oklab,var(--on-hero)_20%,var(--hero))]">
                <span className="block truncate text-[11px] opacity-80">{k.l}</span>
                <span className="tnum block text-[20px] font-bold leading-tight">{k.v}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      <div className="scroll-x -mx-1 mb-4 px-1 pb-1">
        <Segmented<Tab>
          label="Bagian ide"
          value={tab}
          onChange={setTab}
          options={[
            { value: "tren", label: "Tren hari ini" },
            { value: "cari", label: "Cari ide" },
            { value: "momen", label: "Momen" },
            { value: "bank", label: `Bank ide (${ide.length})` },
          ]}
        />
      </div>

      <motion.div key={tab} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        {tab === "tren" && <TrenTab tren={tren} list={trenUrut} cocok={cocok} tambah={tambah} ada={ada} />}
        {tab === "cari" && <CariTab topik={topik.map((t) => t.t)} tambah={tambah} ada={ada} pf={platformAwal} />}
        {tab === "momen" && <MomenTab list={momen} topik={topik[0]?.t} tambah={tambah} ada={ada} />}
        {tab === "bank" && <BankTab ide={ide} setIde={setIde} pilarList={pilarList} platformAwal={platformAwal} jadwalkan={jadwalkan} tambah={tambah} topik={topik} />}
      </motion.div>
      <Toast text={toast} />
    </>
  );
}

/* ---------- Tren hari ini ---------- */
function TrenTab({ tren, list, cocok, tambah, ada }: { tren: ReturnType<typeof useTren>; list: TrenItem[]; cocok: (t: TrenItem) => boolean; tambah: (t: string, s: Sumber) => void; ada: (t: string) => boolean }) {
  const [buka, setBuka] = useState<string | null>(null);
  const [hanyaCocok, setHanyaCocok] = useState(false);
  const tampil = hanyaCocok ? list.filter(cocok) : list;
  const sudut = (j: string) => [
    `Kenapa semua orang lagi cari "${j}"? Penjelasan 30 detik`,
    `${kapital(j)} dari kacamata kreator: apa pelajarannya?`,
    `3 sudut konten soal ${j} tanpa ikut-ikutan`,
  ];
  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="text-ink-2">
            Google Trends Indonesia{tren.diambil ? ` · ${lalu(tren.diambil)}` : ""}
          </span>
          <label className="ml-auto flex items-center gap-1.5 font-semibold">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={hanyaCocok} onChange={(e) => setHanyaCocok(e.target.checked)} />
            Hanya yang cocok
          </label>
          <button onClick={tren.muat} className="rounded-lg border border-line bg-card px-2.5 py-1 font-semibold hover:bg-hl-soft">↻ Muat ulang</button>
        </div>
        {tren.status === "muat" && !list.length && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex animate-pulse gap-3 rounded-2xl border border-line bg-card p-3">
                <div className="h-20 w-20 rounded-xl bg-hl-soft" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 w-1/3 rounded bg-hl-soft" />
                  <div className="h-4 w-2/3 rounded bg-hl-soft" />
                  <div className="h-3 w-full rounded bg-hl-soft" />
                </div>
              </div>
            ))}
          </div>
        )}
        {tren.status === "gagal" && (
          <div className="rounded-2xl border border-line bg-card p-5 text-center">
            <p className="text-[28px]" aria-hidden>📡</p>
            <p className="mt-1 text-[14px] font-semibold">Tren belum bisa diambil</p>
            <p className="mt-0.5 text-[12.5px] text-ink-2">Google sedang tidak menjawab. Coba muat ulang, atau buka langsung lewat tautan di samping.</p>
            <button onClick={tren.muat} className={`${btnCls} mt-3`}>Coba lagi</button>
          </div>
        )}
        {tren.status === "ok" && !tampil.length && <p className="rounded-2xl bg-hl-soft p-4 text-center text-[13px] text-ink-2">Belum ada tren yang cocok hari ini. Matikan filter untuk melihat semua.</p>}
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {tampil.map((t, i) => {
            const c = cocok(t);
            const lvl = t.angka >= 1000 ? 3 : t.angka >= 500 ? 2 : 1;
            const terbuka = buka === t.judul;
            return (
              <motion.li
                key={t.judul}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`flex flex-col rounded-2xl border bg-card p-3 transition hover:shadow-[0_8px_24px_-14px_rgba(0,0,0,.35)] ${c ? "border-accent" : "border-line"}`}
              >
                <div className="flex gap-3">
                  <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, ${nadaTopik(t.judul).a}, ${nadaTopik(t.judul).b})` }}>
                    {t.gambar && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.gambar} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    )}
                    <span className="tnum absolute left-1 top-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10.5px] font-bold text-white">#{i + 1}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-ink-2">
                      <Api level={lvl} />
                      <b className="text-ink">{t.trafik} penelusuran</b>· {lalu(t.waktu)}
                    </p>
                    <h3 className="mt-0.5 text-[15.5px] font-bold leading-snug">{kapital(t.judul)}</h3>
                    {c && <span className="mt-1 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-bold text-link">Cocok untuk kreator</span>}
                  </div>
                </div>
                {t.berita[0] && (
                  <a href={t.berita[0].url} target="_blank" rel="noreferrer" className="mt-2 line-clamp-2 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12px] leading-snug text-ink-2 hover:text-ink">
                    <b className="text-ink">{t.berita[0].sumber}:</b> {t.berita[0].judul} ↗
                  </a>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold">
                  <button onClick={() => setBuka(terbuka ? null : t.judul)} className="rounded-lg bg-[var(--btn)] px-2.5 py-1.5 text-[var(--on-btn)]">
                    {terbuka ? "Tutup" : "Jadikan ide"}
                  </button>
                  <a href={`https://www.tiktok.com/search?q=${encodeURIComponent(t.judul)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-2.5 py-1.5 hover:bg-hl-soft">Cek di TikTok ↗</a>
                  <a href={`https://trends.google.com/trends/explore?geo=ID&q=${encodeURIComponent(t.judul)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-2.5 py-1.5 hover:bg-hl-soft">Grafik ↗</a>
                </div>
                <AnimatePresence>
                  {terbuka && (
                    <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-2 space-y-1 overflow-hidden">
                      {sudut(t.judul).map((s) => (
                        <li key={s}>
                          <button onClick={() => tambah(s, "Tren")} disabled={ada(s)} className="flex w-full items-center gap-2 rounded-lg border border-dashed border-line px-2.5 py-1.5 text-left text-[12.5px] hover:border-accent disabled:opacity-50">
                            <span className="text-link">{ada(s) ? "✓" : "+"}</span>
                            {s}
                          </button>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ul>
      </div>
      <div className="space-y-3 lg:col-span-4">
        <Card>
          <CardHead title="Cek tren di platform" sub="Dibuka di tab baru" />
          <div className="space-y-2">
            {[
              { t: "Hashtag naik di TikTok", d: "TikTok Creative Center, Indonesia", u: "https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en?region=ID", w: "#111" },
              { t: "Lagu naik di TikTok", d: "Audio yang sedang dipakai banyak video", u: "https://ads.tiktok.com/business/creativecenter/inspiration/popular/music/pc/en?region=ID", w: "#ff2d55" },
              { t: "Google Trends lengkap", d: "Semua pencarian yang naik hari ini", u: "https://trends.google.com/trending?geo=ID", w: "#4285f4" },
            ].map((x) => (
              <a key={x.t} href={x.u} target="_blank" rel="noreferrer" className="group flex items-center gap-3 rounded-xl border border-line p-2.5 transition hover:border-accent">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white" style={{ background: x.w }}>
                  <Icon name="arrow" className="h-4 w-4 -rotate-45 transition group-hover:rotate-0" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold">{x.t}</span>
                  <span className="block truncate text-[12px] text-ink-2">{x.d}</span>
                </span>
              </a>
            ))}
          </div>
        </Card>
        <div className="rounded-2xl border border-dashed border-line p-3 text-[12.5px] text-ink-2">
          <b className="text-ink">Cara pakai:</b> pilih tren yang nyambung dengan niche-mu, ketuk <b className="text-ink">Jadikan ide</b>, lalu pilih sudut kontennya. Tren cepat basi, jadwalkan dalam 1–2 hari.
        </div>
      </div>
    </div>
  );
}

/* ---------- Cari ide dari kata kunci ---------- */
function CariTab({ topik, tambah, ada, pf }: { topik: string[]; tambah: (t: string, s: Sumber, x?: Partial<Ide>) => void; ada: (t: string) => boolean; pf: Platform }) {
  const kunci = (t: string) => t.split("&")[0].replace(/#/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const awal = topik[0] ? kunci(topik[0]) : "konten kreator";
  const [q, setQ] = useState(awal);
  const [hasil, setHasil] = useState<{ q: string; saran: Saran[]; status: "muat" | "ok" | "gagal" } | null>(null);
  const [semua, setSemua] = useState(false);
  const cari = useCallback(async (kata: string) => {
    const k = kata.trim();
    if (!k) return;
    setHasil({ q: k, saran: [], status: "muat" });
    setSemua(false);
    try {
      const r = await fetch(`/api/tren?q=${encodeURIComponent(k)}`);
      const j = await r.json();
      if (!r.ok) throw new Error();
      setHasil({ q: k, saran: j.saran, status: "ok" });
    } catch {
      setHasil({ q: k, saran: [], status: "gagal" });
    }
  }, []);
  useEffect(() => {
    cari(awal);
  }, [awal, cari]);
  const chips = Array.from(new Set([...topik.slice(0, 6).map(kunci), "endorse", "konten kreator"]));
  const hooks = rumusHook(kapital(hasil?.q ?? awal), polaJudul(pf));
  const tebal = (s: string, k: string) => {
    const i = s.toLowerCase().indexOf(k.toLowerCase());
    if (i < 0) return <b>{s}</b>;
    return (
      <>
        {s.slice(0, i)}
        <span className="text-ink-2">{s.slice(i, i + k.length)}</span>
        <b>{s.slice(i + k.length)}</b>
      </>
    );
  };
  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Card className="min-w-0 lg:col-span-8">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            cari(q);
          }}
        >
          <label className="relative flex-1">
            <span className="sr-only">Kata kunci</span>
            <Cari className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" />
            <input id="ide-cari" className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="mis. rate card, edit video, brand deal" />
          </label>
          <button className={btnCls}>Cari</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button
              key={c}
              onClick={() => {
                setQ(c);
                cari(c);
              }}
              className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${hasil?.q === c ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-ink-2">Ini yang benar-benar diketik orang di Google dan YouTube. Setiap pencarian = pertanyaan yang bisa kamu jawab dengan konten.</p>
        {hasil?.status === "muat" && <div className="mt-3 grid gap-2 sm:grid-cols-2">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-9 animate-pulse rounded-lg bg-hl-soft" />)}</div>}
        {hasil?.status === "gagal" && <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[13px]">Pencarian belum bisa diambil. Coba lagi sebentar.</p>}
        {hasil?.status === "ok" && (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {(["Google", "YouTube"] as const).map((src) => {
              const l = hasil.saran.filter((s) => s.sumber === src);
              return (
                <div key={src} className="min-w-0">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-bold">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: src === "Google" ? "#4285f4" : "#ff0033" }} />
                    Dicari di {src} <span className="font-normal text-ink-2">({l.length})</span>
                  </p>
                  <ul className="space-y-1">
                    {(semua ? l : l.slice(0, 10)).map((s, i) => (
                      <motion.li key={s.teks} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}>
                        <button onClick={() => tambah(kapital(s.teks), "Pencarian")} disabled={ada(kapital(s.teks))} className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-hl-soft disabled:opacity-50">
                          <Cari className="h-3.5 w-3.5 shrink-0 text-ink-2" />
                          <span className="min-w-0 flex-1 truncate">{tebal(s.teks, hasil.q)}</span>
                          <span className="shrink-0 text-[11.5px] font-semibold text-link opacity-0 transition group-hover:opacity-100">{ada(kapital(s.teks)) ? "✓" : "+ Ide"}</span>
                        </button>
                      </motion.li>
                    ))}
                    {!l.length && <li className="text-[12.5px] text-ink-2">Tidak ada saran.</li>}
                    {!semua && l.length > 10 && (
                      <li>
                        <button onClick={() => setSemua(true)} className="px-2 py-1 text-[12.5px] font-semibold text-link">Tampilkan semua ({l.length})</button>
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      <Card className="min-w-0 lg:col-span-4">
        <CardHead title="Rumus judul" sub={`Untuk “${hasil?.q ?? awal}”. Yang bertanda naik terbukti di akunmu.`} />
        <ul className="space-y-2">
          {hooks.map((h, i) => (
            <motion.li key={h.h} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl border border-line p-2.5">
              <p className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-2">
                {h.c}
                {h.naik && <span className="rounded-full bg-[var(--c1)] px-1.5 text-[10px] text-[var(--on-c1)]">naik</span>}
              </p>
              <p className="text-[13.5px] font-semibold leading-snug">{h.h}</p>
              <button onClick={() => tambah(h.h, "Pencarian")} disabled={ada(h.h)} className="mt-1 text-[12px] font-semibold text-link disabled:text-ink-2">{ada(h.h) ? "✓ Di Bank ide" : "+ Bank ide"}</button>
            </motion.li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ---------- Momen ---------- */
function MomenTab({ list, topik, tambah, ada }: { list: ReturnType<typeof momenMendatang>; topik?: string; tambah: (t: string, s: Sumber, x?: Partial<Ide>) => void; ada: (t: string) => boolean }) {
  const [jenis, setJenis] = useState<JenisMomen | "Semua">("Semua");
  const tampil = list.filter((m) => jenis === "Semua" || m.jenis === jenis);
  const jenisAda = Array.from(new Set(list.map((m) => m.jenis)));
  return (
    <Card>
      <CardHead title="Momen 75 hari ke depan" sub="Siapkan konten 3–7 hari sebelum momennya. Tanggal hari raya berbasis bulan adalah perkiraan." />
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(["Semua", ...jenisAda] as (JenisMomen | "Semua")[]).map((j) => (
          <button key={j} onClick={() => setJenis(j)} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold ${jenis === j ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
            {j !== "Semua" && <span className="h-2 w-2 rounded-full" style={{ background: WARNA_MOMEN[j] }} />}
            {j}
          </button>
        ))}
      </div>
      <ol className="relative space-y-2.5">
        {tampil.map((m, i) => {
          const h = sisaHari(m.tgl);
          const d = new Date(`${m.tgl}T00:00:00Z`);
          const sudut = [...m.sudut, ...(topik ? [`${m.nama} × ${topik}`] : [])];
          return (
            <motion.li key={`${m.tgl}${m.nama}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} className="grid grid-cols-[58px_1fr] gap-3">
              <div className="flex flex-col items-center self-start rounded-2xl py-2.5 text-white" style={{ background: WARNA_MOMEN[m.jenis] }}>
                <span className="tnum text-[22px] font-bold leading-none">{d.getUTCDate()}</span>
                <span className="text-[11px] font-semibold uppercase">{tglPendek(m.tgl).split(" ")[1]}</span>
              </div>
              <div className="min-w-0 rounded-2xl border border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14.5px] font-bold">{m.nama}</h3>
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `color-mix(in oklab, ${WARNA_MOMEN[m.jenis]} 14%, var(--card))`, color: WARNA_MOMEN[m.jenis] }}>
                    {h === 0 ? "Hari ini" : `H-${h}`}
                  </span>
                  <span className="text-[11.5px] text-ink-2">{m.jenis}{m.kira ? " · perkiraan" : ""}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {sudut.map((s) => (
                    <button key={s} onClick={() => tambah(s, "Momen", { tgl: m.tgl })} disabled={ada(s)} className="rounded-full border border-dashed border-line px-2.5 py-1 text-left text-[12px] hover:border-accent hover:bg-hl-soft disabled:opacity-50">
                      {ada(s) ? "✓" : "+"} {s}
                    </button>
                  ))}
                </div>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </Card>
  );
}

/* ---------- Bank ide ---------- */
function BankTab({
  ide,
  setIde,
  pilarList,
  platformAwal,
  jadwalkan,
  tambah,
  topik,
}: {
  ide: Ide[];
  setIde: (f: (l: Ide[]) => Ide[]) => void;
  pilarList: string[];
  platformAwal: Platform;
  jadwalkan: (i: Ide) => void;
  tambah: (t: string, s: Sumber, x?: Partial<Ide>) => void;
  topik: { t: string; n: number; rata: number }[];
}) {
  const [text, setText] = useState("");
  const [platform, setPlatform] = useState<Platform>(platformAwal);
  const [pilar, setPilar] = useState<string>("");
  const [penting, setPenting] = useState(false);
  const [filter, setFilter] = useState<Sumber | "Semua">("Semua");
  const [cari, setCari] = useState("");
  const urut = [...ide].sort((a, b) => Number(b.prioritas === "Tinggi") - Number(a.prioritas === "Tinggi") || (b.dibuat ?? "").localeCompare(a.dibuat ?? ""));
  const tampil = urut.filter((i) => (filter === "Semua" || sumberOf(i.sumber) === filter) && (!cari || i.text.toLowerCase().includes(cari.toLowerCase())));
  const jumlah = (s: Sumber) => ide.filter((i) => sumberOf(i.sumber) === s).length;
  const saranData = topik.length >= 2
    ? [`${topik[0].t} untuk pemula: mulai dari mana?`, `${topik[0].t} vs ${topik[1].t.toLowerCase()}: mana dulu?`, `3 langkah ${topik[1].t.toLowerCase()} yang sering salah`]
    : [];
  return (
    <div className="space-y-3">
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            tambah(text, "Manual", { platform, pilar: pilar || undefined, prioritas: penting ? "Tinggi" : "Sedang" });
            setText("");
          }}
        >
          <div className="flex gap-2">
            <input id="ide-baru" className={`${inputCls} flex-1 !py-3 !text-[16px]`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tulis ide konten, tekan Enter…" />
            <button className={btnCls} disabled={!text.trim()}>Simpan</button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
            {(["tiktok", "instagram"] as Platform[]).map((p) => (
              <button type="button" key={p} onClick={() => setPlatform(p)} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold ${platform === p ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
                {PLATFORM_LABEL[p]}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-line" />
            {pilarList.slice(0, 6).map((p) => (
              <button type="button" key={p} onClick={() => setPilar(pilar === p ? "" : p)} className="rounded-full border px-2.5 py-1 font-semibold" style={pilar === p ? { background: nadaTopik(p).b, borderColor: "transparent", color: "#1d1d1f" } : undefined}>
                {p}
              </button>
            ))}
            <button type="button" onClick={() => setPenting(!penting)} aria-pressed={penting} className={`ml-auto rounded-full border px-2.5 py-1 font-semibold ${penting ? "border-transparent bg-[#f59e0b] text-[#1d1d1f]" : "border-line hover:bg-hl-soft"}`}>
              ★ Prioritas
            </button>
          </div>
        </form>
      </Card>

      {saranData.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-card p-3">
          <span className="mr-1 text-[12.5px] font-bold">✦ Dari datamu:</span>
          {saranData.map((s) => (
            <button key={s} onClick={() => tambah(s, "Dari datamu", { pilar: topik[0].t })} disabled={ide.some((i) => i.text === s)} className="rounded-full border border-dashed border-line px-2.5 py-1 text-[12px] hover:border-accent disabled:opacity-50">
              + {s}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {(["Semua", ...(Object.keys(SUMBER) as Sumber[])] as (Sumber | "Semua")[]).map((s) => {
          const n = s === "Semua" ? ide.length : jumlah(s);
          if (s !== "Semua" && !n) return null;
          return (
            <button key={s} onClick={() => setFilter(s)} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold ${filter === s ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
              {s !== "Semua" && <span className="h-2 w-2 rounded-full" style={{ background: SUMBER[s].warna }} />}
              {s} <span className="opacity-70">{n}</span>
            </button>
          );
        })}
        <label className="relative ml-auto w-full sm:w-56">
          <span className="sr-only">Cari di bank ide</span>
          <Cari className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-2" />
          <input className={`${inputCls} !py-1.5 pl-8 !text-[13px]`} value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari ide…" />
        </label>
      </div>

      {!ide.length && (
        <div className="rounded-3xl border-2 border-dashed border-line bg-card p-8 text-center">
          <motion.div aria-hidden className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-link" animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 2.4, repeat: Infinity }}>
            <Icon name="bulb" className="h-8 w-8" />
          </motion.div>
          <p className="mt-3 text-[15px] font-bold">Bank ide masih kosong</p>
          <p className="mt-1 text-[13px] text-ink-2">Tulis ide di atas, atau ambil dari Tren hari ini, Cari ide, dan Momen.</p>
        </div>
      )}
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false}>
          {tampil.map((i) => {
            const s = sumberOf(i.sumber);
            const n = nadaTopik(i.pilar || i.text);
            const top = i.prioritas === "Tinggi";
            return (
              <motion.li
                layout
                key={i.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -3 }}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card"
              >
                <div className="flex items-center gap-2 px-3 py-2" style={{ background: `linear-gradient(120deg, ${n.a}, ${n.b})`, color: "#1d1d1f" }}>
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white/80 text-[12px] font-bold" style={{ color: SUMBER[s].warna }} title={s}>{SUMBER[s].ikon}</span>
                  <span className="min-w-0 flex-1 truncate text-[11.5px] font-bold">{i.pilar ?? s}</span>
                  <button
                    onClick={() => setIde((l) => l.map((x) => (x.id === i.id ? { ...x, prioritas: top ? "Sedang" : "Tinggi" } : x)))}
                    aria-pressed={top}
                    aria-label={top ? "Hapus prioritas" : "Jadikan prioritas"}
                    className="text-[16px] leading-none"
                    style={{ color: top ? "#d97706" : "rgba(29,29,31,.35)" }}
                  >
                    ★
                  </button>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="text-[14px] font-semibold leading-snug">{i.text}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-ink-2">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: PLATFORM_COLOR[i.platform] }} />{PLATFORM_LABEL[i.platform]}</span>
                    <span>{s}</span>
                    {i.dibuat && <span>{hariLalu(i.dibuat)}</span>}
                    {i.tgl && i.tgl >= TODAY && <span className="font-semibold text-ink">untuk {tglPendek(i.tgl)}</span>}
                  </p>
                  <div className="mt-auto flex gap-1.5 pt-3 text-[12px] font-semibold">
                    <button onClick={() => jadwalkan(i)} className="flex-1 rounded-lg bg-[var(--btn)] py-1.5 text-[var(--on-btn)]">Jadwalkan →</button>
                    <button onClick={() => setIde((l) => l.filter((x) => x.id !== i.id))} className="rounded-lg border border-line px-2.5 py-1.5 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus ide ${i.text}`}>
                      <Icon name="x" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {ide.length > 0 && !tampil.length && <p className="rounded-xl bg-hl-soft p-3 text-center text-[13px] text-ink-2">Tidak ada ide yang cocok dengan filter.</p>}
      {topik.length > 0 && (
        <p className="text-[12px] text-ink-2">
          Topik terkuatmu: <b className="text-ink">{topik[0].t}</b> (rata-rata {compact(topik[0].rata)} views). Ide dengan pilar ini paling layak diprioritaskan.
        </p>
      )}
    </div>
  );
}
