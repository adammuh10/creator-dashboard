import { DS, dateOf, weekday } from "./dataset";
import { banding, engagement, median, postsIn, range, sum, totals, weeklyTarget } from "./data";
import { HARI_PANJANG, pct } from "./format";
import { arusMasuk, isBarter, nilaiDeal, sisaBayar, type Deal } from "./cuan";
import type { Period, Platform, Post } from "./types";

/** Median views per platform, dari semua postingan. */
export function medianPlatform() {
  const m = new Map<Platform, number>();
  for (const p of DS.platforms) m.set(p, median(DS.posts.filter((x) => x.platform === p).map((x) => x.views)));
  return m;
}
export const rasio = (p: Post, med: Map<Platform, number>) => p.views / Math.max(1, med.get(p.platform) ?? 1);

export type Nilai = "A" | "B" | "C" | "D" | "E";
const grade = (x: number, cuts: [number, number, number, number]): Nilai => (["A", "B", "C", "D"] as Nilai[]).find((_, i) => x >= cuts[i]) ?? "E";
const POIN: Record<Nilai, number> = { A: 4, B: 3, C: 2, D: 1, E: 0 };

export interface Rapor {
  key: string;
  label: string;
  nilai: Nilai | null;
  angka: string;
  ket: string;
}

/** Nilai rapor: dibanding diri sendiri, bukan dibanding kreator lain. */
export function nilaiRapor(period: Period) {
  const med = medianPlatform();
  const cur = totals(period, "all");
  const prev = totals(period, "all", 1);
  const posts = postsIn(period, "all");
  const target = Math.max(1, Math.round((weeklyTarget("all") * period) / 7));
  // hanya kalau views kedua periode dari sumber yang sama dan sama-sama lengkap
  const growth = banding(cur.views, prev.views, cur.cov.views, prev.cov.views) ?? null;
  const hits = posts.filter((p) => rasio(p, med) >= 2).length;
  const erAll = median(DS.posts.map(engagement));
  const erCur = median(posts.map(engagement));
  const list: Rapor[] = [
    { key: "tumbuh", label: "Pertumbuhan", nilai: growth == null ? null : grade(growth, [0.2, 0.05, -0.05, -0.2]), angka: growth == null ? "–" : `${growth >= 0 ? "+" : "−"}${pct(Math.abs(growth), Math.abs(growth) < 0.1 ? 1 : 0)}`, ket: growth == null ? (cur.cov.views.singkat ?? prev.cov.views.singkat ?? "Periode sebelumnya belum ada datanya") : "Views dibanding periode sebelumnya" },
    { key: "konsisten", label: "Konsistensi", nilai: grade(posts.length / target, [1, 0.8, 0.6, 0.4]), angka: `${posts.length}/${target} post`, ket: `Target ${weeklyTarget("all")} post per minggu` },
    { key: "hit", label: "Hit rate", nilai: posts.length ? grade(hits / posts.length, [0.25, 0.15, 0.08, 0.03]) : null, angka: `${hits} dari ${posts.length}`, ket: "Postingan ≥2× median views-mu" },
    { key: "er", label: "Kualitas interaksi", nilai: posts.length ? grade(erCur / Math.max(1e-6, erAll), [1.15, 1, 0.9, 0.75]) : null, angka: pct(erCur), ket: `Median ER, biasanya ${pct(erAll)}` },
  ];
  const ada = list.filter((r) => r.nilai);
  const ipk = ada.length ? sum(ada, (r) => POIN[r.nilai!]) / ada.length : null;
  const rata: Nilai | null = ipk == null ? null : ipk >= 3.5 ? "A" : ipk >= 2.5 ? "B" : ipk >= 1.5 ? "C" : ipk >= 0.5 ? "D" : "E";
  return { list, rata, target, hits };
}

/* ---------- Pola: atribut apa yang sering muncul di postingan terbaik ---------- */
const JAM = (h: number) => (h < 6 ? "dini hari (00–06)" : h < 11 ? "pagi (06–11)" : h < 15 ? "siang (11–15)" : h < 18 ? "sore (15–18)" : h < 21 ? "malam (18–21)" : "larut malam (21–24)");
const DUR = (s?: number) => (s == null ? null : s <= 15 ? "≤15 detik" : s <= 30 ? "16–30 detik" : s <= 60 ? "31–60 detik" : "lebih dari 1 menit");
export const ATRIBUT: { nama: string; of: (p: Post) => string | null }[] = [
  { nama: "Format", of: (p) => p.format },
  { nama: "Jam unggah", of: (p) => JAM(p.hour) },
  { nama: "Durasi", of: (p) => DUR(p.durationSec) },
  { nama: "Topik", of: (p) => p.topic || null },
  { nama: "Hari", of: (p) => HARI_PANJANG[weekday(p.day)] },
  { nama: "Judul", of: (p) => (p.title.trim().split(/\s+/).length <= 6 ? "judul pendek (≤6 kata)" : "judul panjang (>6 kata)") },
];

export interface Temuan {
  attr: string;
  v: string;
  n: number; // berapa di grup
  of: number; // ukuran grup
  grup: number; // porsi di grup
  semua: number; // porsi di semua postingan
}

/** Postingan dasar untuk mencari pola. Kalau periode terlalu sedikit, pakai 30 postingan terakhir. */
export function basisPola(period: Period) {
  const p = postsIn(period, "all");
  if (p.length >= 8) return { posts: p, catatan: null as string | null };
  const all = [...DS.posts].sort((a, b) => a.day - b.day || a.hour - b.hour).slice(-30);
  return { posts: all, catatan: `Periode ini baru ${p.length} postingan, jadi pola dihitung dari ${all.length} postingan terakhir.` };
}

export function polaKonten(posts: Post[], med: Map<Platform, number>) {
  const s = [...posts].sort((a, b) => rasio(b, med) - rasio(a, med));
  const q = Math.max(1, Math.round(s.length / 4));
  const top = s.slice(0, q);
  const bot = s.length > 1 ? s.slice(-q) : [];
  const cari = (grp: Post[]) => {
    if (!grp.length) return [];
    const out: (Temuan & { skor: number })[] = [];
    for (const a of ATRIBUT) {
      const vals = [...new Set(posts.map(a.of).filter((v): v is string => !!v))];
      if (vals.length < 2) continue;
      let best: (Temuan & { skor: number }) | null = null;
      for (const v of vals) {
        const n = grp.filter((p) => a.of(p) === v).length;
        const g = n / grp.length;
        const all = posts.filter((p) => a.of(p) === v).length / posts.length;
        const skor = g - all;
        if (n >= Math.min(2, grp.length) && (!best || skor > best.skor)) best = { attr: a.nama, v, n, of: grp.length, grup: g, semua: all, skor };
      }
      if (best && best.skor > 0.08) out.push(best);
    }
    return out.sort((x, y) => y.skor - x.skor);
  };
  return { top, bot, berhasil: cari(top).slice(0, 4), kurang: cari(bot).slice(0, 3) };
}

/** Nilai terbaik per atribut berdasar median ×median (minimal 2 postingan per kelompok). */
export function terbaikPer(posts: Post[], med: Map<Platform, number>, of: (p: Post) => string | null) {
  const g = new Map<string, number[]>();
  for (const p of posts) {
    const k = of(p);
    if (k) g.set(k, [...(g.get(k) ?? []), rasio(p, med)]);
  }
  return [...g].filter(([, r]) => r.length >= 2).map(([v, r]) => ({ v, r: median(r), n: r.length })).sort((a, b) => b.r - a.r);
}

/* ---------- Endorsement di periode laporan ---------- */
const iso = (d: Date) => d.toISOString().slice(0, 10);
export function cuanPeriode(deals: Deal[], period: Period) {
  const r = range(period);
  const a = iso(dateOf(r.start));
  const b = iso(dateOf(r.end));
  const inR = (d?: string) => !!d && d >= a && d <= b;
  // uang masuk per tanggal: DP dihitung di tanggal DP, sisanya di tanggal lunas; barter bukan uang
  const cair = deals.map((d) => ({ d, n: sum(arusMasuk(d).filter((x) => inR(x.tgl)), (x) => x.nilai) })).filter((x) => x.n > 0);
  const tayang = deals.filter((d) => inR(d.postDate));
  const nunggak = deals.filter((d) => sisaBayar(d) > 0 && d.konten === "Posted");
  return {
    cair: sum(cair, (x) => x.n),
    nCair: cair.length,
    tayang: tayang.length,
    nBarter: tayang.filter(isBarter).length,
    nilaiTayang: sum(tayang, nilaiDeal),
    nunggak: sum(nunggak, sisaBayar),
    nNunggak: nunggak.length,
    telat: nunggak.filter((d) => d.bayar === "Telat").length,
  };
}

/* ---------- Laporan kampanye: cocokkan deal dengan postingan ---------- */
export function platformItem(desc: string): Platform | null {
  if (/tiktok/i.test(desc)) return "tiktok";
  if (/youtube|shorts/i.test(desc)) return "youtube";
  if (/facebook|fb/i.test(desc)) return "facebook";
  if (/\big\b|instagram|reels|carousel|story|feed/i.test(desc)) return "instagram";
  return null;
}
export function dayOfIso(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return DS.days - 1 - Math.round((DS.last - Date.UTC(y, m - 1, d)) / 86400000);
}
/** Kandidat postingan di sekitar tanggal tayang deal, dan tebakan otomatis. */
export function kandidatKampanye(deal: Deal) {
  // belum ada tanggal posting: pakai hari terakhir data sebagai patokan
  const day = deal.postDate ? dayOfIso(deal.postDate) : DS.days - 1;
  const pf = new Set(deal.items.map((i) => platformItem(i.desc)).filter((p): p is Platform => !!p));
  const near = [...DS.posts].sort((a, b) => Math.abs(a.day - day) - Math.abs(b.day - day) || b.views - a.views);
  const kandidat = near.slice(0, 12).sort((a, b) => a.day - b.day || a.hour - b.hour);
  const brand = deal.brand.toLowerCase();
  const tebak = new Set<string>(DS.posts.filter((p) => brand.length > 2 && Math.abs(p.day - day) <= 10 && p.title.toLowerCase().includes(brand)).map((p) => p.id));
  if (!tebak.size)
    for (const p of pf) {
      const c = near.find((x) => x.platform === p && Math.abs(x.day - day) <= 3);
      if (c) tebak.add(c.id);
    }
  for (const id of tebak) if (!kandidat.some((k) => k.id === id)) kandidat.push(DS.posts.find((p) => p.id === id)!);
  kandidat.sort((a, b) => Number(tebak.has(b.id)) - Number(tebak.has(a.id)) || a.day - b.day || a.hour - b.hour);
  return { kandidat, tebak: [...tebak], day, diLuar: day < 0 || day > DS.days - 1 };
}
