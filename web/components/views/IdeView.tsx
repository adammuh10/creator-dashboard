"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Toast, btnCls, inputCls } from "../ui/Modal";
import { nadaTopik } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import type { Berita, Saran, TrenItem } from "@/app/api/tren/route";
import { addDays, TODAY } from "@/lib/cuan";
import { sum } from "@/lib/data";
import { DS } from "@/lib/dataset";
import { useAuth } from "@/lib/auth";
import { useData } from "@/lib/data-context";
import { compact } from "@/lib/format";
import { calonNiche, masukNiche, NICHE_UMUM, rapikanKata, type Calon, type Niche } from "@/lib/niche";
import { PROFILE } from "@/lib/demo";
import { isoRel } from "@/lib/hari";
import { kategoriDari, KATEGORI, momenMendatang, sisaHari, sudutNiche, type JenisMomen, type KategoriNiche } from "@/lib/momen";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { uid, useLocal } from "@/lib/store";
import { polaJudul } from "@/lib/strategi";
import { judulDariPencarian } from "@/lib/judul";
import { rentangPendek, type Periode } from "@/lib/periode";
import { KONTEN, miripJudul, VERSI_ALUR, type Konten } from "@/lib/tugas";
import type { Platform, Post } from "@/lib/types";
import { Pas } from "../ui/Pas";
import { koma } from "@/lib/lokal";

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

/** Berita 3 hari terakhir di Google News Indonesia untuk kata kunci niche (dipakai kalau tren harian tidak ada yang masuk niche). */
function useBerita(kata: string[] | undefined, aktif: boolean) {
  const [st, setSt] = useState<{ status: "diam" | "muat" | "ok" | "gagal"; list: Berita[] }>({ status: "diam", list: [] });
  const kunci = (kata ?? []).filter((k) => !/^(tiktok|instagram|ig|konten|kreator|youtube|video)$/i.test(k)).slice(0, 6).join("|");
  useEffect(() => {
    if (!kunci || !aktif) return;
    let hidup = true;
    setSt((x) => ({ ...x, status: "muat" }));
    fetch(`/api/tren?berita=${encodeURIComponent(kunci)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        if (hidup) setSt({ status: "ok", list: j.berita as Berita[] });
      })
      .catch(() => hidup && setSt({ status: "gagal", list: [] }));
    return () => {
      hidup = false;
    };
  }, [kunci, aktif]);
  return st;
}

/** Yang sedang diketik orang di Google & YouTube untuk tiap kata kunci niche (saran pencarian, gratis). */
type Dicari = { k: string; saran: Saran[] };
function useDicari(kata: string[] | undefined) {
  const [st, setSt] = useState<{ status: "diam" | "muat" | "ok" | "gagal"; list: Dicari[] }>({ status: "diam", list: [] });
  // kata kunci yang terlalu umum ("tiktok", "konten") tidak memberi saran yang berguna
  const kunci = (kata ?? []).filter((k) => !/^(tiktok|instagram|ig|konten|kreator|youtube|video)$/i.test(k)).slice(0, 6).join("|");
  useEffect(() => {
    if (!kunci) return setSt({ status: "diam", list: [] });
    let hidup = true;
    setSt((x) => ({ ...x, status: "muat" }));
    fetch(`/api/tren?niche=${encodeURIComponent(kunci)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        if (hidup) setSt({ status: "ok", list: (j.kata as Dicari[]).filter((x) => x.saran.length) });
      })
      .catch(() => hidup && setSt({ status: "gagal", list: [] }));
    return () => {
      hidup = false;
    };
  }, [kunci]);
  return st;
}

const NICHE_DEMO: Niche = { nama: PROFILE.niche, kata: ["kreator", "konten", "endorse", "rate card", "brand deal", "influencer", "tiktok", "instagram"], dicek: isoRel(-20) };

export function IdeView() {
  const [tab, setTab] = useState<Tab>("tren");
  const { demo } = useAuth();
  const { ds } = useData();
  const { platform: pf } = usePrefs();
  const reduce = useReducedMotionConfig();
  const [ide, setIde] = useLocal<Ide[]>("ide", demo ? IDE_AWAL() : []);
  const [, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };
  const tren = useTren();
  const [niche, setNiche] = useLocal<Niche | null>("niche", demo ? NICHE_DEMO : null);
  const [mk] = useLocal<{ niche?: string }>("mediakit", {});
  const dicari = useDicari(niche?.kata);
  const { periode } = useData();
  // TikTok Studio: kueri pencarian yang membawa penonton ke akunmu (dari screenshot terbaru)
  const kueriTT = useMemo(() => [...periode].filter((p) => p.platform === "tiktok" && p.kueri?.length).sort((a, b) => b.end.localeCompare(a.end) || a.days - b.days)[0], [periode]);
  const [qAwal, setQAwal] = useState<string | undefined>();
  useEffect(() => {
    // dari Ringkasan: /ide?q=kata → langsung cari ide dari kata itu
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setQAwal(q);
      setTab("cari");
    }
  }, []);
  const calon = useMemo(() => calonNiche(DS.posts), [ds]); // eslint-disable-line react-hooks/exhaustive-deps
  const platformAwal: Platform = pf === "instagram" ? "instagram" : "tiktok";

  // topik dari postingan: dipakai untuk pilar, pencarian cepat, dan menilai tren yang cocok
  const topik = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const p of DS.posts) if (p.topic && p.topic !== "Tanpa hashtag") m.set(p.topic, [...(m.get(p.topic) ?? []), p.views]);
    return [...m.entries()].map(([t, v]) => ({ t, n: v.length, rata: sum(v, (x) => x) / v.length })).sort((a, b) => b.rata - a.rata);
  }, [ds]);
  const pilarList = useMemo(() => Array.from(new Set([...topik.map((t) => t.t), ...ide.map((i) => i.pilar).filter(Boolean)] as string[])).slice(0, 10), [topik, ide]);
  // hanya tren yang masuk niche yang sudah dikonfirmasi kreator; tren di luar niche tidak ditampilkan
  const cocok = (t: TrenItem) => !!niche && masukNiche([t.judul, ...t.berita.map((b) => b.judul)].join(" "), niche.kata);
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
    setKonten((l) => [...l, { id: uid(), title: i.text, platform: i.platform, date, stage: 0, v: VERSI_ALUR, format, prioritas: i.prioritas === "Tinggi" ? "tinggi" : i.prioritas === "Rendah" ? "rendah" : "sedang", asal: `Bank ide · ${i.sumber}` }]);
    setIde((l) => l.filter((x) => x.id !== i.id));
    flash(`Masuk ke To-do list, terbit ${tglPendek(date)}`);
  };

  const trenUrut = useMemo(() => tren.tren.filter(cocok).sort((a, b) => b.angka - a.angka), [tren.tren, niche]); // eslint-disable-line react-hooks/exhaustive-deps
  const judulAtas = [...trenUrut.map((t) => kapital(t.judul)), ...(kueriTT?.kueri ?? []).map((k) => kapital(k.label)), ...dicari.list.flatMap((d) => d.saran.slice(0, 1).map((x) => kapital(x.teks)))];
  const momenDekat = momen.find((m) => m.jenis !== "Gajian");

  return (
    <>
      <PageHeader title="Ide & Tren" sub="Yang dicari penontonmu di TikTok, yang diketik orang di Google dan YouTube seputar niche-mu, tren Google Indonesia, momen yang akan datang, dan bank ide kontenmu." />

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
              {niche ? `Lagi ramai di niche-mu · ${niche.nama}` : "Tren mengikuti niche-mu"}
            </p>
            <AnimatePresence mode="wait">
              <motion.p
                key={judulAtas[0] ?? `${tren.status}${dicari.status}`}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-display mt-1 text-[28px] font-bold leading-tight sm:text-[36px]"
              >
                {!niche ? "Pastikan dulu niche-mu" : judulAtas[0] ?? (tren.status === "muat" || dicari.status === "muat" ? "Mengambil tren…" : "Belum ada tren besar di niche-mu hari ini")}
              </motion.p>
            </AnimatePresence>
            {!niche ? (
              <p className="mt-1 text-[13px] opacity-85">Tren di luar niche-mu tidak ditampilkan. Konfirmasi niche-mu di bawah supaya trennya tepat.</p>
            ) : judulAtas.length > 1 ? (
              <p className="mt-1 text-[13px] opacity-85">Juga: {judulAtas.slice(1, 3).join(" · ")}</p>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { l: "Dicari orang", v: niche ? String(trenUrut.length + (kueriTT?.kueri?.length ?? 0) + dicari.list.reduce((a, d) => a + d.saran.length, 0)) : "–", on: () => setTab("tren") },
              { l: momenDekat ? `${momenDekat.nama}` : "Momen terdekat", v: momenDekat ? (sisaHari(momenDekat.tgl) === 0 ? "Hari ini" : `H-${sisaHari(momenDekat.tgl)}`) : "–", on: () => setTab("momen") },
              { l: "Bank ide", v: String(ide.length), on: () => setTab("bank") },
            ].map((k) => (
              <button key={k.l} onClick={k.on} className="rounded-2xl relative bg-[color-mix(in_oklab,var(--on-hero)_12%,var(--hero))] p-2.5 text-left transition hover:bg-[color-mix(in_oklab,var(--on-hero)_20%,var(--hero))]">
                <span className="block [overflow-wrap:anywhere] text-[11px] opacity-80">{k.l}</span>
                <Pas className="tnum text-[20px] font-bold leading-tight">{k.v}</Pas>
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      <div className="mb-4">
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
        {tab === "tren" && (
          <TrenTab
            tren={tren}
            list={trenUrut}
            dicari={dicari}
            kueriTT={kueriTT}
            keCari={(q) => {
              setQAwal(q);
              setTab("cari");
            }}
            niche={niche}
            simpanNiche={(n) => setNiche({ ...n, kata: rapikanKata(n.kata), dicek: TODAY })}
            calon={calon}
            usulNama={mk.niche}
            tambah={tambah}
            ada={ada}
          />
        )}
        {tab === "cari" && <CariTab key={qAwal ?? ""} q0={qAwal} topik={niche?.kata.length ? niche.kata : topik.map((t) => t.t)} tambah={tambah} ada={ada} pf={platformAwal} />}
        {tab === "momen" && <MomenTab list={momen} niche={niche} tambah={tambah} ada={ada} />}
        {tab === "bank" && <BankTab ide={ide} setIde={setIde} pilarList={pilarList} platformAwal={platformAwal} jadwalkan={jadwalkan} tambah={tambah} topik={topik} posts={ds.posts} />}
      </motion.div>
      <Toast text={toast} />
    </>
  );
}

/* ---------- Niche: tebak dari data, kreator yang memastikan ---------- */
function NicheKartu({ niche, simpan, calon, usulNama }: { niche: Niche | null; simpan: (n: Omit<Niche, "dicek">) => void; calon: Calon[]; usulNama?: string }) {
  const [ubah, setUbah] = useState(!niche);
  const [nama, setNama] = useState(niche?.nama ?? usulNama ?? "");
  const [kata, setKata] = useState<string[]>(niche?.kata ?? calon.slice(0, 5).map((c) => c.kata));
  const [baru, setBaru] = useState("");
  // niche tersimpan baru terbaca setelah halaman dimuat: isi form dan tutup editornya
  const awal = useRef(niche);
  useEffect(() => {
    if (awal.current || !niche) return;
    awal.current = niche;
    setUbah(false);
    setNama(niche.nama);
    setKata(niche.kata);
  }, [niche]);
  const tambahKata = () => {
    const k = rapikanKata([baru])[0];
    if (k && !kata.includes(k)) setKata((l) => [...l, k]);
    setBaru("");
  };
  if (niche && !ubah)
    return (
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-card p-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-semibold text-ink-2">Niche kamu · dikonfirmasi {tglPendek(niche.dicek)}</p>
          <p className="text-[15px] font-bold">{niche.nama}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {niche.kata.map((k) => <span key={k} className="rounded-full bg-hl-soft px-2 py-0.5 text-[11.5px] font-semibold">{k}</span>)}
          </div>
        </div>
        <button type="button" onClick={() => { setNama(niche.nama); setKata(niche.kata); setUbah(true); }} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold hover:bg-hl-soft">Ubah niche</button>
      </div>
    );
  return (
    <Card className="mb-3">
      <CardHead title={niche ? "Ubah niche" : "Langkah 1: pastikan niche-mu"} sub="Tren dan berita hanya diambil dari kata kunci ini. Yang di luar niche-mu tidak ditampilkan." />
      {calon.length > 0 ? (
        <>
          <p className="text-[12.5px] text-ink-2">Tebakan dari hashtag postinganmu. Pilih yang benar-benar topikmu (angka = berapa postingan yang memakainya dan rata-rata views-nya):</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {calon.map((c) => {
              const on = kata.includes(c.kata);
              return (
                <button key={c.kata} type="button" aria-pressed={on} onClick={() => setKata((l) => (on ? l.filter((x) => x !== c.kata) : [...l, c.kata]))} className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${on ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
                  {on ? "✓ " : ""}{c.kata} <span className="font-normal opacity-75">· {c.n} post · {compact(c.rata)} views</span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <p className="text-[12.5px] text-ink-2">Belum ada postingan untuk ditebak. Pilih yang paling dekat, lalu sesuaikan kata kuncinya:</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {NICHE_UMUM.map((n) => (
              <button key={n.nama} type="button" onClick={() => { setNama(n.nama); setKata(n.kata); }} className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${nama === n.nama ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
                {n.nama}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[12px] font-medium text-ink-2">Nama niche</span>
          <input className={inputCls} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. Tips karier untuk fresh graduate" />
        </label>
        <div>
          <span className="mb-1 block text-[12px] font-medium text-ink-2">Tambah kata kunci</span>
          <div className="flex gap-2">
            <input
              className={inputCls}
              value={baru}
              onChange={(e) => setBaru(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  tambahKata();
                }
              }}
              placeholder="mis. interview kerja"
              aria-label="Kata kunci baru"
            />
            <button type="button" className="shrink-0 rounded-xl border border-line px-3 text-[13px] font-semibold hover:bg-hl-soft" onClick={tambahKata} disabled={!baru.trim()}>Tambah</button>
          </div>
          <p className="mt-1 text-[11.5px] text-ink-2">Tulis seperti orang mengetik di Google, pakai spasi: “kerja remote”, bukan “kerjaremote”. Berita dan tren lebih mudah ketemu.</p>
        </div>
      </div>
      <div className="mt-3">
        <p className="text-[12px] font-medium text-ink-2">Kata kunci terpilih ({kata.length})</p>
        <div className="mt-1 flex min-h-[30px] flex-wrap gap-1.5">
          {kata.map((k) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full bg-hl-soft py-0.5 pl-2.5 pr-1 text-[12px] font-semibold">
              {k}
              <button type="button" onClick={() => setKata((l) => l.filter((x) => x !== k))} className="grid h-5 w-5 place-items-center rounded-full text-ink-2 hover:bg-card" aria-label={`Hapus ${k}`}>✕</button>
            </span>
          ))}
          {!kata.length && <span className="text-[12px] text-ink-2">Belum ada. Pilih atau tambah minimal 2.</span>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btnCls} disabled={!nama.trim() || kata.length < 2} onClick={() => { simpan({ nama: nama.trim(), kata }); setUbah(false); }}>
          <Icon name="save" className="h-4 w-4 shrink-0" />Ya, ini niche-ku
        </button>
        {niche && <button type="button" className="rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft" onClick={() => setUbah(false)}>Batal</button>}
        {(!nama.trim() || kata.length < 2) && <span className="text-[12px] text-ink-2">Isi nama niche dan minimal 2 kata kunci.</span>}
      </div>
    </Card>
  );
}

/* ---------- Tren hari ini (hanya yang masuk niche) ---------- */
function TrenTab({ tren, list, dicari, kueriTT, keCari, niche, simpanNiche, calon, usulNama, tambah, ada }: {
  tren: ReturnType<typeof useTren>;
  list: TrenItem[];
  dicari: ReturnType<typeof useDicari>;
  kueriTT?: Periode;
  keCari: (q: string) => void;
  niche: Niche | null;
  simpanNiche: (n: Omit<Niche, "dicek">) => void;
  calon: Calon[];
  usulNama?: string;
  tambah: (t: string, s: Sumber) => void;
  ada: (t: string) => boolean;
}) {
  const [buka, setBuka] = useState<string | null>(null);
  // tren harian Google hanya ±10 judul dan jarang masuk niche: kalau kosong, ambil berita 3 hari terakhir seputar niche
  const berita = useBerita(niche?.kata, tren.status === "ok" && !list.length);
  const sudut = (j: string) => [
    `Kenapa semua orang lagi cari "${j}"? Penjelasan 30 detik`,
    `${kapital(j)}: apa artinya buat penontonku?`,
    `3 hal yang orang lewatkan soal ${j}`,
  ];
  const Ide = ({ k, l }: { k: string; l: string[] }) => (
    <AnimatePresence>
      {buka === k && (
        <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-2 space-y-1 overflow-hidden">
          {l.map((s) => (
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
  );
  const tagOf = (k: string) => k.replace(/\s+/g, "");
  const kueri = kueriTT?.kueri ?? [];
  return (
    <div>
      <NicheKartu key={niche?.dicek ?? "baru"} niche={niche} simpan={simpanNiche} calon={calon} usulNama={usulNama} />
      {niche && (
        <div className="grid gap-3 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            {/* TikTok Studio: kueri pencarian penontonmu sendiri */}
            <section>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
                <h3 className="text-[15px] font-bold">Dicari penontonmu di TikTok</h3>
                <span className="text-[12px] text-ink-2">{kueriTT ? `TikTok Studio · Kueri pencarian · ${rentangPendek(kueriTT)}` : "dari screenshot TikTok Studio"}</span>
              </div>
              {kueri.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {kueri.map((k, i) => (
                    <motion.li key={k.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="rounded-2xl border border-accent bg-card p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="min-w-0 text-[15px] font-bold leading-snug">{kapital(k.label)}</h4>
                        <span className="tnum shrink-0 text-[12px] font-semibold text-ink-2">{Math.round(k.pct * 1000) / 10}%</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-line/60">
                        <motion.div className="h-full rounded-full bg-[var(--seq)]" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (k.pct / kueri[0].pct) * 100)}%` }} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold">
                        <button onClick={() => keCari(k.label)} className="inline-flex items-center gap-1 rounded-lg bg-[var(--btn)] px-2.5 py-1.5 text-[var(--on-btn)]"><Icon name="search" className="h-4 w-4 shrink-0" />Cari judul</button>
                        <button onClick={() => setBuka(buka === k.label ? null : k.label)} className="rounded-lg border border-line px-2.5 py-1.5 hover:bg-hl-soft">{buka === k.label ? "Tutup" : "Sudut konten"}</button>
                      </div>
                      <Ide k={k.label} l={[`Jawaban lengkap: ${k.label}`, `${kapital(k.label)} versi aku, step by step`, `Yang orang salah paham soal ${k.label}`]} />
                    </motion.li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-hl-soft p-4 text-[13px] text-ink-2">
                  Upload screenshot TikTok Studio → Analisis → Ikhtisar bagian <b className="text-ink">Kueri pencarian</b> di menu Impor. Kata yang dicari penontonmu sendiri akan muncul di sini dan jadi bahan judul paling tepat.
                </p>
              )}
            </section>

            {/* Saran pencarian Google & YouTube per kata kunci niche */}
            <section>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
                <h3 className="text-[15px] font-bold">Lagi dicari seputar niche-mu</h3>
                <span className="text-[12px] text-ink-2">yang diketik orang di Google dan YouTube sekarang · ketuk untuk bikin judul</span>
              </div>
              {dicari.status === "muat" && <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-hl-soft" />)}</div>}
              {dicari.status === "gagal" && <p className="rounded-2xl bg-hl-soft p-4 text-[13px]">Saran pencarian belum bisa diambil. Coba lagi sebentar.</p>}
              {dicari.status === "ok" && !dicari.list.length && <p className="rounded-2xl bg-hl-soft p-4 text-[13px] text-ink-2">Belum ada saran pencarian untuk kata kunci niche-mu. Coba kata kunci yang lebih spesifik di atas.</p>}
              <div className="space-y-2">
                {dicari.list.map((d) => (
                  <div key={d.k} className="rounded-2xl border border-line bg-card p-3">
                    <p className="mb-1.5 text-[12px] font-semibold text-ink-2">
                      Kata kunci <b className="text-ink">{d.k}</b>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {d.saran.map((x) => (
                        <button key={x.teks} onClick={() => keCari(x.teks)} className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12.5px] hover:border-accent hover:bg-hl-soft">
                          <span className="h-2 w-2 rounded-full" style={{ background: x.sumber === "Google" ? "#4285f4" : "#ff0033" }} />
                          {x.teks}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Google Trends yang masuk niche */}
            <section>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h3 className="flex-1 text-[15px] font-bold">Lagi naik di Google Indonesia, cocok dengan niche-mu</h3>
                <span className="text-[12px] text-ink-2">{tren.diambil ? lalu(tren.diambil) : ""}</span>
                <button onClick={tren.muat} className="rounded-lg border border-line bg-card px-2.5 py-1 text-[12px] font-semibold hover:bg-hl-soft">↻ Muat ulang</button>
              </div>
              {tren.status === "muat" && !list.length && <div className="h-20 animate-pulse rounded-2xl bg-hl-soft" />}
              {tren.status === "gagal" && <p className="rounded-2xl bg-hl-soft p-4 text-[13px]">Google Trends sedang tidak menjawab. Coba muat ulang sebentar lagi.</p>}
              {tren.status === "ok" && !list.length && (
                <div className="space-y-3">
                  <p className="text-[12.5px] text-ink-2">
                    Dari {tren.tren.length} pencarian yang naik di Google Indonesia hari ini, belum ada yang pas dengan niche-mu.
                    {berita.list.length > 0 ? " Ini yang sedang ramai diberitakan seputar niche-mu (3 hari terakhir):" : berita.status === "gagal" ? " Kata yang dicari orang seputar niche-mu ada di atas; tren umum hari ini di bawah sebagai referensi." : ""}
                  </p>
                  {berita.status === "muat" && <div className="h-20 animate-pulse rounded-2xl bg-hl-soft" />}
                  {berita.status === "ok" && !berita.list.length && <p className="rounded-2xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada berita baru untuk kata kunci niche-mu. Coba tambah kata kunci yang lebih umum di niche-mu.</p>}
                  {berita.list.length > 0 && (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {berita.list.slice(0, 6).map((b) => (
                        <li key={b.url} className="flex flex-col rounded-2xl border border-line bg-card p-3">
                          <p className="text-[11px] text-ink-2">
                            {b.sumber} · {lalu(b.waktu)}
                          </p>
                          <a href={b.url} target="_blank" rel="noreferrer" className="mt-0.5 text-[13.5px] font-semibold leading-snug hover:text-link hover:underline">
                            {b.judul}
                          </a>
                          <div className="mt-auto pt-2">
                            <button onClick={() => setBuka(buka === b.url ? null : b.url)} className="text-[12px] font-semibold text-link">
                              {buka === b.url ? "Tutup" : "Jadikan ide →"}
                            </button>
                          </div>
                          <Ide k={b.url} l={[`Tanggapanku soal: ${b.judul}`, `${b.judul}: apa artinya buat kamu?`, `Aku coba bahas ${b.judul.split(/[,:–-]/)[0].trim()} dalam 30 detik`]} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {tren.tren.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[12px] font-semibold text-ink-2">Tren umum hari ini (di luar niche-mu, sebagai referensi)</p>
                      <div className="flex flex-wrap gap-1.5">
                        {[...tren.tren].sort((a, b) => b.angka - a.angka).map((t) => (
                          <a key={t.judul} href={`https://www.google.com/search?q=${encodeURIComponent(t.judul)}`} target="_blank" rel="noreferrer" className="rounded-full border border-line bg-card px-2.5 py-1 text-[12px] hover:bg-hl-soft">
                            {kapital(t.judul)} <span className="text-ink-2">· {t.trafik}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {list.map((t, i) => {
                  const lvl = t.angka >= 1000 ? 3 : t.angka >= 500 ? 2 : 1;
                  return (
                    <motion.li key={t.judul} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="flex flex-col rounded-2xl border border-accent bg-card p-3">
                      <div className="flex gap-3">
                        <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, ${nadaTopik(t.judul).a}, ${nadaTopik(t.judul).b})` }}>
                          {t.gambar && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={t.gambar} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-ink-2">
                            <Api level={lvl} />
                            <b className="text-ink">{t.trafik} penelusuran</b>· {lalu(t.waktu)}
                          </p>
                          <h4 className="mt-0.5 text-[15px] font-bold leading-snug">{kapital(t.judul)}</h4>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold">
                        <button onClick={() => setBuka(buka === t.judul ? null : t.judul)} className="inline-flex items-center gap-1 rounded-lg bg-[var(--btn)] px-2.5 py-1.5 text-[var(--on-btn)]"><Icon name={buka === t.judul ? "x" : "spark"} className="h-4 w-4 shrink-0" />{buka === t.judul ? "Tutup" : "Jadikan ide"}</button>
                        <a href={`https://www.tiktok.com/search?q=${encodeURIComponent(t.judul)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-2.5 py-1.5 hover:bg-hl-soft">TikTok ↗</a>
                      </div>
                      <Ide k={t.judul} l={sudut(t.judul)} />
                    </motion.li>
                  );
                })}
              </ul>
            </section>
          </div>

          <div className="space-y-3 lg:col-span-4">
            <Card>
              <CardHead title="Inspo di TikTok & Instagram" sub="Buka pencarian langsung di aplikasinya untuk melihat video yang sedang ramai" />
              <ul className="space-y-1.5">
                {niche.kata.slice(0, 8).map((k) => (
                  <li key={k} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line p-2">
                    <span className="w-full break-words text-[13px] font-semibold">{k}</span>
                    <a href={`https://www.tiktok.com/search?q=${encodeURIComponent(k)}`} target="_blank" rel="noreferrer" className="rounded-md px-2 py-1 text-[11.5px] font-bold text-white" style={{ background: "#111" }}>TikTok</a>
                    <a href={`https://www.tiktok.com/tag/${encodeURIComponent(tagOf(k))}`} target="_blank" rel="noreferrer" className="rounded-md border border-line px-2 py-1 text-[11.5px] font-semibold">#{tagOf(k)}</a>
                    <a href={`https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(k)}`} target="_blank" rel="noreferrer" className="rounded-md px-2 py-1 text-[11.5px] font-bold text-white" style={{ background: PLATFORM_COLOR.instagram }}>IG</a>
                  </li>
                ))}
              </ul>
              <a href="https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en?region=ID" target="_blank" rel="noreferrer" className="mt-2 block text-[12.5px] font-semibold text-link">Hashtag yang naik di TikTok Indonesia (Creative Center) ↗</a>
              <a href="https://ads.tiktok.com/business/creativecenter/inspiration/popular/music/pc/en?region=ID" target="_blank" rel="noreferrer" className="mt-1 block text-[12.5px] font-semibold text-link">Lagu yang naik di TikTok Indonesia ↗</a>
              <a href={`https://trends.google.com/trends/explore?geo=ID&date=today%203-m&q=${encodeURIComponent(niche.kata.filter((k) => !/^(tiktok|instagram|konten|kreator)$/i.test(k)).slice(0, 5).join(","))}`} target="_blank" rel="noreferrer" className="mt-1 block text-[12.5px] font-semibold text-link">Bandingkan kata kunci niche-mu di Google Trends ↗</a>
              <p className="mt-2 text-[11.5px] text-ink-2">TikTok dan Instagram tidak membagikan data tren gratis ke aplikasi lain, jadi tombol ini membuka halamannya langsung.</p>
            </Card>
            <div className="rounded-2xl border border-dashed border-line p-3 text-[12.5px] text-ink-2">
              <b className="text-ink">Cara pakai:</b> ketuk kata yang dicari orang, lalu pilih judul di tab Cari ide. Kata dari TikTok Studio paling tepat karena itu pencarian penontonmu sendiri.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Cari ide dari kata kunci ---------- */
function CariTab({ q0, topik, tambah, ada, pf }: { q0?: string; topik: string[]; tambah: (t: string, s: Sumber, x?: Partial<Ide>) => void; ada: (t: string) => boolean; pf: Platform }) {
  const kunci = (t: string) => t.split("&")[0].replace(/#/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const awal = q0 ? kunci(q0) : topik[0] ? kunci(topik[0]) : "konten kreator";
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
  const chips = Array.from(new Set(topik.slice(0, 8).map(kunci)));
  const ciri = useMemo(() => polaJudul(pf), [pf]);
  const hooks = useMemo(() => judulDariPencarian(hasil?.q ?? awal, hasil?.status === "ok" ? hasil.saran.map((x) => x.teks) : [], ciri), [hasil, awal, ciri]);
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
          <button className={btnCls}><Icon name="search" className="h-4 w-4 shrink-0" />Cari</button>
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
                          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{tebal(s.teks, hasil.q)}</span>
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
        <CardHead title="Usulan judul" sub={`${hooks.length} judul dari pencarian asli seputar “${hasil?.q ?? awal}”. Bertanda naik = pola yang terbukti di akunmu.`} />
        {hasil?.status === "muat" && <div className="space-y-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-hl-soft" />)}</div>}
        <ul className={`space-y-2 ${hasil?.status === "muat" ? "hidden" : ""}`}>
          {hooks.map((h, i) => (
            <motion.li key={h.h} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl border border-line p-2.5">
              <p className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-2">
                {h.c}
                {h.naik && <span className="rounded-full bg-[var(--c1)] px-1.5 text-[10px] text-[var(--on-c1)]">naik</span>}
              </p>
              <p className="text-[13.5px] font-semibold leading-snug">{h.h}</p>
              {h.dari && <p className="mt-0.5 [overflow-wrap:anywhere] text-[11px] text-ink-2">dari pencarian “{h.dari}”</p>}
              <button onClick={() => tambah(h.h, "Pencarian")} disabled={ada(h.h)} className="mt-1 text-[12px] font-semibold text-link disabled:text-ink-2">{ada(h.h) ? "✓ Di Bank ide" : "+ Bank ide"}</button>
            </motion.li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ---------- Momen ---------- */
function MomenTab({ list, niche, tambah, ada }: { list: ReturnType<typeof momenMendatang>; niche: Niche | null; tambah: (t: string, s: Sumber, x?: Partial<Ide>) => void; ada: (t: string) => boolean }) {
  const [jenis, setJenis] = useState<JenisMomen | "Semua">("Semua");
  const kat = useMemo<KategoriNiche[]>(() => (niche ? kategoriDari([niche.nama, ...niche.kata].join(" ")) : []), [niche]);
  const [hanyaCocok, setHanyaCocok] = useState(false);
  const isi = list.map((m) => ({ m, khusus: sudutNiche(m, kat) }));
  const tampil = isi.filter(({ m, khusus }) => (jenis === "Semua" || m.jenis === jenis) && (!hanyaCocok || khusus.length > 0));
  const jenisAda = Array.from(new Set(list.map((m) => m.jenis)));
  const nCocok = isi.filter((x) => x.khusus.length).length;
  return (
    <Card>
      <CardHead
        title="Momen 75 hari ke depan"
        sub={
          kat.length
            ? `Sudut khusus hanya muncul kalau momennya nyambung dengan niche ${kat.map((k) => KATEGORI[k].label).join(" & ")} (${nCocok} dari ${list.length} momen). Sisanya sudut umum.`
            : "Siapkan konten 3–7 hari sebelum momennya. Isi niche di tab Tren hari ini supaya muncul sudut yang cocok dengan niche-mu."
        }
      />
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(["Semua", ...jenisAda] as (JenisMomen | "Semua")[]).map((j) => (
          <button key={j} onClick={() => setJenis(j)} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold ${jenis === j ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
            {j !== "Semua" && <span className="h-2 w-2 rounded-full" style={{ background: WARNA_MOMEN[j] }} />}
            {j}
          </button>
        ))}
        {kat.length > 0 && (
          <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold">
            <input type="checkbox" checked={hanyaCocok} onChange={(e) => setHanyaCocok(e.target.checked)} className="accent-[var(--accent)]" />
            Hanya yang nyambung dengan niche-mu
          </label>
        )}
      </div>
      {!tampil.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Tidak ada momen yang cocok dengan pilihan ini.</p>}
      <ol className="relative space-y-2.5">
        {tampil.map(({ m, khusus }, i) => {
          const h = sisaHari(m.tgl);
          const d = new Date(`${m.tgl}T00:00:00Z`);
          return (
            <motion.li key={`${m.tgl}${m.nama}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} className={`grid grid-cols-[58px_1fr] gap-3 ${kat.length && !khusus.length ? "opacity-75" : ""}`}>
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
                  {khusus.length > 0 && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-link">Cocok untuk niche-mu</span>}
                </div>
                {khusus.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {khusus.map(({ s }) => (
                      <button key={s} onClick={() => tambah(s, "Momen", { tgl: m.tgl })} disabled={ada(s)} className="rounded-full border border-accent bg-accent-soft/40 px-2.5 py-1 text-left text-[12px] font-medium hover:bg-hl-soft disabled:opacity-50">
                        {ada(s) ? "✓" : "+"} {s}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.umum.map((s) => (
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
  posts,
}: {
  ide: Ide[];
  setIde: (f: (l: Ide[]) => Ide[]) => void;
  pilarList: string[];
  platformAwal: Platform;
  jadwalkan: (i: Ide) => void;
  tambah: (t: string, s: Sumber, x?: Partial<Ide>) => void;
  topik: { t: string; n: number; rata: number }[];
  posts: Post[];
}) {
  const [text, setText] = useState("");
  /** Postingan lama yang mirip ide ini: biar tahu hasilnya dulu, bukan menebak. */
  const miripLama = (t: string) =>
    posts.map((p) => ({ p, m: miripJudul(t, p.title) })).filter((x) => x.m >= 0.5).sort((a, b) => b.m - a.m || b.p.views - a.p.views)[0]?.p;
  const medianPf = (pf: Platform) => {
    const v = posts.filter((p) => p.platform === pf).map((p) => p.views).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)] : 0;
  };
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
            <button className={btnCls} disabled={!text.trim()}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan</button>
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
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-[11.5px] font-bold">{i.pilar ?? s}</span>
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
                  {(() => {
                    const lama = miripLama(i.text);
                    if (!lama) return null;
                    const r = lama.views / Math.max(1, medianPf(lama.platform));
                    return (
                      <p className="mt-2 rounded-lg bg-hl-soft px-2 py-1.5 text-[11.5px] leading-snug">
                        Mirip postinganmu &ldquo;{lama.title}&rdquo;: <b className="tnum">{compact(lama.views)}</b> views,{" "}
                        {r >= 1.2 ? <b>{r.toFixed(1).replace(".", koma())}× biasanya. Layak dibuat lagi.</b> : r <= 0.8 ? "di bawah biasanya. Coba sudut lain." : "setara biasanya."}
                      </p>
                    );
                  })()}
                  <div className="mt-auto flex gap-1.5 pt-3 text-[12px] font-semibold">
                    <button onClick={() => jadwalkan(i)} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--btn)] py-1.5 text-[var(--on-btn)]"><Icon name="calendar" className="h-4 w-4 shrink-0" />Jadwalkan</button>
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
