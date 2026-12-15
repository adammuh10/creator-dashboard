// Data dari screenshot yang berlaku untuk satu RENTANG tanggal (mis. "30 hari": 10 Nov – 9 Des).
// Aturan supaya tidak tabrakan:
// - Angka total akun disimpan per rentang persis, tidak pernah dijumlahkan atau disebar ke data harian.
// - Rentang sama (±1 hari) = data yang sama: angka baru menggantikan yang lama dan perubahannya dicatat.
// - Rentang berbeda disimpan terpisah, lalu dicek silang (30 hari tidak boleh lebih besar dari 60 hari yang memuatnya).
// - Audiens adalah potret pada satu tanggal: potret yang lebih lama tidak menimpa yang lebih baru.
import type { AudPart, ImpDaily } from "./importer";
import type { Platform } from "./types";
import { lokal } from "./lokal";

export const AKUN = {
  followers: "followers",
  netFollowers: "net followers",
  follows: "follows",
  unfollows: "unfollows",
  views: "views",
  viewers: "penonton unik",
  newViewers: "penonton baru",
  followerViews: "views dari followers",
  nonFollowerViews: "views dari non-followers",
  interactions: "interaksi",
  profileVisits: "kunjungan profil",
  linkTaps: "klik link bio",
  likes: "suka",
  comments: "komentar",
  shares: "dibagikan",
  saves: "disimpan",
  reposts: "repost",
  replies: "balasan",
} as const;
export type AkunKey = keyof typeof AKUN;
/** Angka yang bertambah seiring panjang rentang (boleh dibandingkan antar rentang). */
export const AKUMULASI: AkunKey[] = ["follows", "unfollows", "views", "followerViews", "nonFollowerViews", "interactions", "profileVisits", "linkTaps", "likes", "comments", "shares", "saves", "reposts", "replies"];

export interface Periode {
  id: string;
  platform: Platform;
  start: string; // YYYY-MM-DD
  end: string;
  days: number;
  savedAt: string;
  akun: Partial<Record<AkunKey, number>>;
  viewsByType?: Record<string, number>;
  interactionsByType?: Record<string, number>;
  /** TikTok: sumber lalu lintas (porsi 0..1, seperti di Ikhtisar) */
  trafik?: { label: string; pct: number }[];
  /** TikTok: kueri pencarian yang membawa penonton (porsi 0..1) */
  kueri?: { label: string; pct: number }[];
  /** angka yang diisi atau diubah sendiri oleh pengguna (bukan dari screenshot) */
  manual?: AkunKey[];
  /** angka yang ditarik langsung dari akun terhubung (sinkron) */
  sinkron?: AkunKey[];
  /** angka yang di aplikasinya hanya ditulis singkat (mis. "11,2 rb"): ditampilkan singkat juga */
  bulat?: AkunKey[];
}

export interface AudMeta {
  asOf: string; // tanggal potret audiens
  start?: string;
  end?: string;
  /** hari (0 = Senin) yang jam aktifnya benar-benar dari screenshot; hari lain kosong */
  activeDays?: number[];
  /** TikTok: potret tab Penonton, terpisah dari tab Pengikut */
  penonton?: AudMeta;
}

const D = 864e5;
const t = (s: string) => new Date(s + "T00:00:00Z").getTime();
export const tambahHari = (s: string, n: number) => new Date(t(s) + n * D).toISOString().slice(0, 10);
export const selisihHari = (a: string, b: string) => Math.round((t(a) - t(b)) / D);
const fmt = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString(lokal(), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tglPendek = (s: string) => `${Number(s.slice(8, 10))} ${BLN[Number(s.slice(5, 7)) - 1]}`;
/** "3 Des – 9 Des" */
export const rentangPendek = (p: { start: string; end: string }) =>
  p.start.slice(0, 4) === p.end.slice(0, 4) ? `${tglPendek(p.start)} – ${tglPendek(p.end)}` : `${tglPendek(p.start)} ${p.start.slice(0, 4)} – ${tglPendek(p.end)} ${p.end.slice(0, 4)}`;
export const labelPeriode = (p: { start: string; end: string; days: number }) => `${fmt(p.start)} – ${fmt(p.end)} (${p.days} hari)`;
const angka = (n: number) => n.toLocaleString(lokal());

/**
 * Angka akun dari screenshot untuk `days` hari terakhir yang berakhir di `akhir`.
 * Tanggal akhir boleh sehari lebih awal (Insight menghitung sampai kemarin); rentang persisnya selalu ditulis saat ditampilkan.
 */
export function periodePas(list: Periode[], platform: Platform | "all", days: number, akhir: string) {
  if (platform === "all") return undefined;
  return list
    .filter((p) => p.platform === platform && p.days === days && [0, 1].includes(selisihHari(akhir, p.end)))
    .sort((a, b) => b.end.localeCompare(a.end) || Object.keys(b.akun).length - Object.keys(a.akun).length)[0];
}

/**
 * Lengkapi rentang dari apa yang terbaca. Kalau hanya "30 hari" yang terlihat, rentangnya berakhir kemarin
 * (begitu cara Instagram dan TikTok menghitung). Tanggal di masa depan berarti tahunnya salah baca.
 */
export function rapikanRentang(r: { days: number | null; start: string | null; end: string | null }, today: string): { start: string; end: string; days: number; catatan: string[] } | null {
  const catatan: string[] = [];
  const ok = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
  let start = ok(r.start);
  let end = ok(r.end);
  let days = r.days && r.days > 0 && r.days < 1200 ? Math.round(r.days) : null;
  const mundurSetahun = (s: string) => `${Number(s.slice(0, 4)) - 1}${s.slice(4)}`;
  if (end && selisihHari(end, today) > 0) end = mundurSetahun(end);
  if (start && selisihHari(start, today) > 0) start = mundurSetahun(start);
  if (!end && days) end = tambahHari(today, -1);
  if (!end) return null;
  if (!start && days) start = tambahHari(end, 1 - days);
  if (!start) return null;
  if (selisihHari(end, start) < 0) [start, end] = [end, start];
  const hitung = selisihHari(end, start) + 1;
  if (days && Math.abs(hitung - days) > 1) catatan.push(`Rentang tertulis ${days} hari, tapi tanggalnya ${hitung} hari. Dipakai tanggalnya.`);
  days = hitung;
  if (selisihHari(today, end) > 7) catatan.push(`Rentang ini berakhir ${fmt(end)}, bukan kemarin. Screenshot lama?`);
  return { start, end, days, catatan };
}

const samaRentang = (a: { start: string; end: string }, b: { start: string; end: string }) => Math.abs(selisihHari(a.start, b.start)) <= 1 && Math.abs(selisihHari(a.end, b.end)) <= 1;
const beda = (a: number, b: number, tol: number) => Math.abs(a - b) > Math.max(1, tol * Math.max(Math.abs(a), Math.abs(b)));

/** Cek isi satu rentang dengan dirinya sendiri. */
function cekDalam(p: Periode): string[] {
  const a = p.akun;
  const c: string[] = [];
  if (a.netFollowers !== undefined && a.follows !== undefined && a.unfollows !== undefined && beda(a.follows - Math.abs(a.unfollows), a.netFollowers, 0.01))
    c.push(`⚠ Net followers (${angka(a.netFollowers)}) tidak sama dengan follows − unfollows (${angka(a.follows - Math.abs(a.unfollows))}). Cek lagi angkanya.`);
  if (a.views !== undefined && a.followerViews !== undefined && a.nonFollowerViews !== undefined && beda(a.followerViews + a.nonFollowerViews, a.views, 0.02))
    c.push(`⚠ Views dari followers + non-followers (${angka(a.followerViews + a.nonFollowerViews)}) jauh dari total views (${angka(a.views)}).`);
  if (a.viewers !== undefined && a.views !== undefined && a.viewers > a.views * 1.01) c.push(`⚠ Penonton unik lebih besar dari views. Kemungkinan salah baca.`);
  return c;
}

/** Cek silang dengan rentang lain dan data harian dari koneksi akun. */
function cekSilang(p: Periode, lain: Periode[], daily: ImpDaily[]): string[] {
  const c: string[] = [];
  for (const q of lain) {
    if (q.platform !== p.platform || samaRentang(p, q)) continue;
    const [kecil, besar] = q.start <= p.start && q.end >= p.end ? [p, q] : p.start <= q.start && p.end >= q.end ? [q, p] : [null, null];
    if (kecil && besar) {
      for (const k of AKUMULASI) {
        const x = kecil.akun[k];
        const y = besar.akun[k];
        if (x !== undefined && y !== undefined && Math.abs(x) > Math.abs(y) * 1.01 + 1)
          c.push(`⚠ ${AKUN[k]} ${kecil.days} hari (${angka(x)}) lebih besar dari ${besar.days} hari (${angka(y)}), padahal rentangnya lebih pendek. Salah satu screenshot keliru.`);
      }
    }
    if (p.akun.followers !== undefined && q.akun.followers !== undefined && Math.abs(selisihHari(p.end, q.end)) <= 1 && beda(p.akun.followers, q.akun.followers, 0.005))
      c.push(`⚠ Total followers per ${fmt(p.end)} berbeda dengan screenshot ${q.days} hari (${angka(q.akun.followers)}).`);
  }
  const api = daily.filter((d) => d.platform === p.platform && d.followers && Math.abs(selisihHari(d.date, p.end)) <= 1).map((d) => d.followers!);
  if (p.akun.followers !== undefined && api.length && api.every((f) => beda(f, p.akun.followers!, 0.01)))
    c.push(`⚠ Total followers (${angka(p.akun.followers)}) berbeda dengan data akun terhubung (${angka(api[0])}).`);
  return c;
}

export type HasilPeriode = { list: Periode[]; status: "baru" | "sama" | "diperbarui" | "dilengkapi" | "konflik"; catatan: string[]; beda?: string[] };

/**
 * Masukkan satu rentang ke daftar tanpa menimpa rentang lain.
 * Kalau rentang yang sama sudah ada dengan angka berbeda, tidak ada yang diubah sebelum pengguna memilih:
 * `pilih` = "ganti" (pakai angka baru) atau "biarkan" (angka lama tetap, hanya yang kosong diisi).
 */
export function simpanPeriode(list: Periode[], inc: Periode, daily: ImpDaily[], pilih?: "ganti" | "biarkan"): HasilPeriode {
  const i = list.findIndex((q) => q.platform === inc.platform && samaRentang(q, inc));
  const catatan = cekDalam(inc);
  if (i < 0) {
    const lain = list.filter((q) => q.platform === inc.platform);
    if (lain.length) catatan.push(`Disimpan terpisah dari rentang lain (${lain.map((q) => `${q.days} hari`).join(", ")}); tidak dijumlahkan.`);
    return { list: [...list, inc], status: "baru", catatan: [...catatan, ...cekSilang(inc, list, daily)] };
  }
  const lama = list[i];
  const ubah: string[] = [];
  let tambah = 0;
  for (const k of Object.keys(inc.akun) as AkunKey[]) {
    const a = lama.akun[k];
    const b = inc.akun[k]!;
    if (a === undefined) tambah++;
    else if (a !== b) ubah.push(`${AKUN[k]} ${angka(a)} → ${angka(b)}`);
  }
  const tipeBaru = (x?: Record<string, number>, y?: Record<string, number>) => !!y && Object.entries(y).some(([k, v]) => x?.[k] !== v);
  const tipe = tipeBaru(lama.viewsByType, inc.viewsByType) || tipeBaru(lama.interactionsByType, inc.interactionsByType);
  const lain = (x?: unknown, y?: unknown) => !!y && JSON.stringify(x) !== JSON.stringify(y);
  const ekstra = lain(lama.trafik, inc.trafik) || lain(lama.kueri, inc.kueri);
  if (ekstra) tambah++;
  if (!ubah.length && !tambah && !tipe) return { list, status: "sama", catatan: ["Rentang ini sudah tersimpan dengan angka yang sama. Dilewati."] };
  const bentrok = ubah.length > 0 || (tipe && !!(lama.viewsByType || lama.interactionsByType));
  if (bentrok && !pilih) return { list, status: "konflik", catatan, beda: ubah.length ? ubah : ["angka per jenis konten berbeda"] };
  const ganti = pilih !== "biarkan";
  const gabung: Periode = {
    ...lama,
    savedAt: inc.savedAt,
    akun: ganti ? { ...lama.akun, ...inc.akun } : { ...inc.akun, ...lama.akun },
    viewsByType: ganti ? (inc.viewsByType ?? lama.viewsByType) : (lama.viewsByType ?? inc.viewsByType),
    interactionsByType: ganti ? (inc.interactionsByType ?? lama.interactionsByType) : (lama.interactionsByType ?? inc.interactionsByType),
    trafik: ganti ? (inc.trafik ?? lama.trafik) : (lama.trafik ?? inc.trafik),
    kueri: ganti ? (inc.kueri ?? lama.kueri) : (lama.kueri ?? inc.kueri),
    bulat: (() => {
      const dariBaru = (k: AkunKey) => ganti || lama.akun[k] === undefined;
      const b = [...(lama.bulat ?? []).filter((k) => !(k in inc.akun && dariBaru(k))), ...(inc.bulat ?? []).filter(dariBaru)];
      return b.length ? [...new Set(b)] : undefined;
    })(),
  };
  if (!ganti && !tambah) return { list, status: "sama", catatan: ["Angka lama dipertahankan."] };
  if (ubah.length && ganti) catatan.push(`Diganti dengan angka baru: ${ubah.join(", ")}.`);
  const next = list.map((q, k) => (k === i ? gabung : q));
  return { list: next, status: ubah.length && ganti ? "diperbarui" : "dilengkapi", catatan: [...catatan, ...cekSilang(gabung, next.filter((_, k) => k !== i), daily)] };
}

/**
 * Masukkan total akun hasil sinkron. Angka dari akun langsung menggantikan angka screenshot di rentang yang sama,
 * kecuali yang diisi sendiri oleh pengguna. Rentang sinkron lama yang bertumpuk dengan yang baru dibuang,
 * jadi riwayatnya tetap rapi (kira-kira satu rentang per 7/30 hari).
 */
export function simpanSinkron(list: Periode[], inc: Periode): Periode[] {
  const murniSinkron = (q: Periode) => !q.manual?.length && (Object.keys(q.akun) as AkunKey[]).every((k) => q.sinkron?.includes(k));
  const tumpuk = (q: Periode) => {
    const a = Math.max(t(q.start), t(inc.start));
    const b = Math.min(t(q.end), t(inc.end));
    return b >= a && (b - a) / D + 1 > inc.days / 2;
  };
  const sisa = list.filter((q) => !(q.platform === inc.platform && q.days === inc.days && !samaRentang(q, inc) && murniSinkron(q) && tumpuk(q)));
  const i = sisa.findIndex((q) => q.platform === inc.platform && samaRentang(q, inc));
  if (i < 0) return [...sisa, inc];
  const lama = sisa[i];
  const jaga = new Set(lama.manual ?? []);
  const akun = { ...lama.akun };
  const sinkron = new Set(lama.sinkron ?? []);
  for (const [k, v] of Object.entries(inc.akun) as [AkunKey, number][])
    if (!jaga.has(k)) {
      akun[k] = v;
      sinkron.add(k);
    }
  const bulat = lama.bulat?.filter((k) => !(k in inc.akun) || jaga.has(k));
  const baru: Periode = {
    ...lama,
    savedAt: inc.savedAt,
    akun,
    sinkron: [...sinkron],
    viewsByType: inc.viewsByType ?? lama.viewsByType,
    interactionsByType: inc.interactionsByType ?? lama.interactionsByType,
    bulat: bulat?.length ? bulat : undefined,
  };
  return sisa.map((q, j) => (j === i ? baru : q));
}

/* ---------- Audiens ---------- */
type Sh = { label: string; pct: number };
const samaShare = (a?: Sh[], b?: Sh[]) =>
  !!a && !!b && a.length === b.length && b.every((x) => { const y = a.find((z) => z.label === x.label); return !!y && Math.abs(y.pct - x.pct) < 0.002; });

export type HasilAud = { aud?: AudPart; meta?: AudMeta; status: "baru" | "sama" | "diperbarui" | "lama"; isi: string[]; catatan: string[] };

/**
 * Gabungkan potret audiens. `row` = jam aktif satu hari (24 nilai, sudah zona waktu lokal) bila harinya diketahui.
 */
export function simpanAudiens(cur: AudPart | undefined, meta: AudMeta | undefined, inc: AudPart, asOf: string, row?: { day: number; vals: number[] } | null): HasilAud {
  if (meta && selisihHari(asOf, meta.asOf) < 0)
    return { status: "lama", isi: [], catatan: [`Data audiens per ${fmt(asOf)} lebih lama dari yang tersimpan (${fmt(meta.asOf)}). Dilewati supaya data terbaru tidak tertimpa.`] };
  const out: AudPart = {};
  const isi: string[] = [];
  const catatan: string[] = [];
  const nama = { gender: "gender", age: "umur", countries: "negara", cities: "kota" } as const;
  // Screenshot hasil scroll sering hanya memuat sebagian baris (mis. umur 13-17 dan 18-24 saja):
  // gabungkan per label supaya potongan tidak menghapus baris lain. Potret yang lebih baru mengganti nilai label yang sama.
  const lebihBaru = !meta || selisihHari(asOf, meta.asOf) > 0;
  for (const k of ["gender", "age", "countries", "cities"] as const) {
    if (!inc[k]?.length) continue;
    const lama = cur?.[k] ?? [];
    const sebagian = lama.length > inc[k]!.length;
    const gab = lebihBaru && !sebagian ? inc[k]! : [...lama.filter((x) => !inc[k]!.some((y) => y.label === x.label)), ...inc[k]!].sort((x, y) => y.pct - x.pct);
    if (samaShare(lama, gab)) continue;
    out[k] = gab;
    isi.push(nama[k]);
  }
  if (inc.newViewers !== undefined && inc.newViewers !== cur?.newViewers) {
    out.newViewers = inc.newViewers;
    isi.push("penonton baru");
  }
  const hari = new Set(meta?.activeDays ?? []);
  const samaBaris = (x?: number[], y?: number[]) => !!x && !!y && x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 0.01);
  if (row && hari.has(row.day) && samaBaris(cur?.active?.[row.day], row.vals)) row = null;
  if (row) {
    // hari yang belum pernah di-screenshot dibiarkan kosong (nol), tidak dikarang dari hari lain
    const ada = new Map<number, number[]>();
    if (cur?.active) hari.forEach((d) => cur.active![d] && ada.set(d, cur.active![d]));
    ada.set(row.day, row.vals);
    hari.add(row.day);
    out.active = Array.from({ length: 7 }, (_, d) => ada.get(d) ?? new Array(24).fill(0));
    isi.push(`jam aktif ${["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"][row.day]}`);
    if (hari.size < 7) catatan.push(`Jam aktif baru ada untuk ${hari.size} dari 7 hari; hari lain dibiarkan kosong. Screenshot hari lain untuk melengkapi.`);
  } else if (inc.active) {
    out.active = inc.active;
    isi.push("jam aktif");
  }
  if (!isi.length) return { status: "sama", isi, catatan: ["Data audiens ini sama dengan yang sudah tersimpan. Dilewati."] };
  return { aud: out, meta: { ...meta, asOf, activeDays: [...hari].sort() }, status: cur ? "diperbarui" : "baru", isi, catatan };
}
