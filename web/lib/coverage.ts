import type { ImpAud, ImpDaily, ImpPost } from "./importer";
import type { AkunKey, Periode } from "./periode";
import type { Platform } from "./types";

/** ada: terbaca penuh · kira: diperkirakan atau terkumpul pelan-pelan · tidak: belum ada */
export type Status = "ada" | "kira" | "tidak";
/** note: keterangan untuk status "kira" · dari: asal angkanya, selalu ditampilkan kalau ada */
/** cara: cara mengisinya, ditampilkan kalau masih kosong */
export interface Item { key: string; label: string; group: "Per video" | "Akun" | "Audiens"; status: Status; note?: string; dari?: string; cara?: string }

/** Angka total akun dari screenshot (mis. "dari screenshot 7 & 30 hari"), kalau ada. */
export function dariSS(periode: Periode[], platform: Platform, key: AkunKey) {
  const hari = [...new Set(periode.filter((p) => p.platform === platform && p.akun[key] !== undefined).map((p) => p.days))].sort((a, b) => a - b);
  if (!hari.length) return undefined;
  const sinkron = periode.some((p) => p.platform === platform && p.sinkron?.includes(key));
  return `total akun ${sinkron ? "dari akun terhubung" : "dari screenshot"} ${hari.join(" & ")} hari`;
}

const any = (ps: ImpPost[], f: (p: ImpPost) => unknown) => ps.some((p) => { const v = f(p); return typeof v === "number" ? v > 0 : v !== undefined; });

/** Data TikTok yang dipakai dashboard, dan mana yang sudah ada di data pengguna (dari koneksi atau file). */
export function tiktokCoverage(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud, periode: Periode[] = []): Item[] {
  const ps = posts.filter((p) => p.platform === "tiktok");
  const ds = daily.filter((d) => d.platform === "tiktok");
  const a = aud.tiktok;
  const has = ps.length > 0;
  const s = (ok: boolean): Status => (ok ? "ada" : "tidak");
  const snaps = ds.filter((d) => d.followers).length;
  // Per video: sebagian kalau baru sedikit video yang punya angka ini (mis. dari beberapa screenshot).
  const pv = (f: (p: ImpPost) => number | undefined): { status: Status; note?: string } => {
    const c = ps.filter((p) => (f(p) ?? 0) > 0).length;
    if (!c) return { status: "tidak" };
    return c >= ps.length / 2 ? { status: "ada" } : { status: "kira", note: `baru ${c} dari ${ps.length} video` };
  };
  return [
    { key: "title", label: "Judul dan tagar", group: "Per video", status: s(has) },
    { key: "date", label: "Waktu unggah", group: "Per video", status: s(has) },
    { key: "dur", label: "Durasi video", group: "Per video", status: s(any(ps, (p) => p.durationSec)) },
    { key: "views", label: "Views", group: "Per video", status: s(any(ps, (p) => p.views)) },
    { key: "likes", label: "Suka", group: "Per video", status: s(any(ps, (p) => p.likes)) },
    { key: "comments", label: "Komentar", group: "Per video", status: s(any(ps, (p) => p.comments)) },
    { key: "shares", label: "Dibagikan", group: "Per video", status: s(any(ps, (p) => p.shares)) },
    {
      key: "profile", label: "Kunjungan profil", group: "Per video",
      ...(ds.some((d) => d.profileVisits) ? { status: "ada" as Status } : dariSS(periode, "tiktok", "profileVisits") ? { status: "ada" as Status, dari: dariSS(periode, "tiktok", "profileVisits") } : pv((p) => p.profileVisits)),
    },
    { key: "followers", label: "Total followers", group: "Akun", status: s(snaps > 0 || !!dariSS(periode, "tiktok", "followers")) },
    // angka per hari hanya dari file ekspor; tidak diperkirakan dari tanggal unggah
    { key: "dviews", label: "Views per hari", group: "Akun", status: s(ds.some((d) => d.views > 0)) },
    {
      key: "dfollow", label: "Pengikut per hari", group: "Akun",
      status: ds.some((d) => d.follows !== undefined) ? "ada" : snaps > 1 ? "kira" : "tidak",
      note: "terkumpul dari catatan tiap sinkron, mulai hari terhubung",
    },
    { key: "age", label: "Umur pengikut", group: "Audiens", status: s(!!a?.age?.length) },
    { key: "gender", label: "Gender pengikut", group: "Audiens", status: s(!!a?.gender?.length) },
    { key: "country", label: "Negara pengikut", group: "Audiens", status: s(!!a?.countries?.length) },
    { key: "city", label: "Kota pengikut", group: "Audiens", status: s(!!a?.cities?.length) },
    { key: "active", label: "Jam aktif pengikut", group: "Audiens", status: s(!!a?.active?.some((r) => r.some((v) => v > 0))) },
    // tidak ikut di file ekspor TikTok Studio (Viewers.xlsx hanya berisi penonton baru vs kembali)
    { key: "pdemo", label: "Gender, umur, lokasi penonton", group: "Audiens", status: s(!!(a?.penonton?.gender?.length || a?.penonton?.age?.length || a?.penonton?.countries?.length)) },
    { key: "newv", label: "Penonton baru", group: "Audiens", status: s(a?.penonton?.newViewers !== undefined || !!dariSS(periode, "tiktok", "newViewers")) },
  ];
}

/** File TikTok Studio yang berisi data yang masih kosong. Gender, umur, lokasi penonton tidak ada di file mana pun. */
export const SUMBER: Record<string, string> = {
  profile: "Ikhtisar",
  dviews: "Ikhtisar", dfollow: "Pengikut", age: "Pengikut", gender: "Pengikut", country: "Pengikut", city: "Pengikut", active: "Pengikut", newv: "Penonton",
};

/** Data Instagram yang dipakai dashboard, dan mana yang sudah terbaca. */
export function instagramCoverage(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud, periode: Periode[] = []): Item[] {
  const ps = posts.filter((p) => p.platform === "instagram");
  const ds = daily.filter((d) => d.platform === "instagram");
  const a = aud.instagram;
  const has = ps.length > 0;
  const s = (ok: boolean): Status => (ok ? "ada" : "tidak");
  return [
    { key: "title", label: "Caption dan tagar", group: "Per video", status: s(has) },
    { key: "date", label: "Waktu unggah", group: "Per video", status: s(has) },
    { key: "likes", label: "Suka", group: "Per video", status: s(any(ps, (p) => p.likes)) },
    { key: "comments", label: "Komentar", group: "Per video", status: s(any(ps, (p) => p.comments)) },
    { key: "views", label: "Views", group: "Per video", status: s(any(ps, (p) => p.views)) },
    { key: "shares", label: "Dibagikan", group: "Per video", status: s(any(ps, (p) => p.shares)) },
    { key: "saves", label: "Disimpan", group: "Per video", status: s(any(ps, (p) => p.saves)) },
    { key: "followers", label: "Total followers", group: "Akun", status: s(ds.some((d) => d.followers) || !!dariSS(periode, "instagram", "followers")) },
    // Instagram tidak membagikan kunjungan profil per postingan lewat login; yang ada angka total akun dari Insight
    {
      key: "profile", label: "Kunjungan profil", group: "Akun",
      status: s(any(ps, (p) => p.profileVisits) || !!dariSS(periode, "instagram", "profileVisits")),
      dari: any(ps, (p) => p.profileVisits) ? undefined : dariSS(periode, "instagram", "profileVisits"),
    },
    { key: "dfollow", label: "Followers baru per hari", group: "Akun", status: s(ds.some((d) => d.follows !== undefined)) },
    { key: "age", label: "Umur", group: "Audiens", status: s(!!a?.age?.length) },
    { key: "gender", label: "Gender", group: "Audiens", status: s(!!a?.gender?.length) },
    { key: "country", label: "Negara", group: "Audiens", status: s(!!a?.countries?.length) },
    { key: "city", label: "Kota", group: "Audiens", status: s(!!a?.cities?.length) },
    { key: "active", label: "Jam aktif followers", group: "Audiens", status: s(!!a?.active?.length) },
  ];
}

/* ---------- Data apa dari mana ---------- */
/** ya = didapat lengkap · sebagian = lihat keterangan */
export type Tingkat = "ya" | "sebagian";
export type Jalur = "akun" | "file" | "ss";
export interface Asal { akun?: Tingkat; file?: Tingkat; ss?: Tingkat; ket?: string }
export const JALUR: { k: Jalur; label: string }[] = [
  { k: "akun", label: "Hubungkan akun" },
  { k: "file", label: "File ekspor" },
  { k: "ss", label: "Screenshot + AI" },
];
/** Screenshot tidak membuat video baru; angkanya ditempel ke video yang sudah ada dari akun atau file. */
const PV = { akun: "ya", file: "ya", ss: "sebagian" } as const;
export const ASAL: Record<"tiktok" | "instagram", Record<string, Asal>> = {
  tiktok: {
    title: { akun: "ya", file: "ya" },
    date: { akun: "ya", file: "ya" },
    dur: { akun: "ya", ss: "sebagian" },
    views: PV, likes: PV, comments: PV, shares: PV,
    profile: { file: "ya", ss: "ya", ket: "File: per hari. Screenshot: total periode." },
    followers: { akun: "ya", file: "ya", ss: "ya" },
    dviews: { file: "ya" },
    dfollow: { akun: "sebagian", file: "ya", ket: "Akun: dicatat tiap sinkron, mulai hari terhubung." },
    age: { ss: "ya" },
    gender: { file: "ya", ss: "ya" },
    country: { file: "ya", ss: "ya" },
    city: { ss: "ya" },
    active: { file: "ya", ss: "ya", ket: "Screenshot: satu hari per screenshot." },
    pdemo: { ss: "ya", ket: "Screenshot tab Penonton (Viewers), bukan tab Pengikut (Followers)." },
    newv: { file: "ya", ss: "ya" },
  },
  instagram: {
    title: { akun: "ya", file: "ya" },
    date: { akun: "ya", file: "ya" },
    likes: PV, comments: PV, views: PV, shares: PV, saves: PV,
    followers: { akun: "ya", ss: "ya" },
    profile: { akun: "ya", file: "ya", ss: "ya" },
    dfollow: { akun: "ya", file: "ya" },
    age: { akun: "ya", ss: "ya", ket: "Akun: minimal 100 followers." },
    gender: { akun: "ya", ss: "ya", ket: "Akun: minimal 100 followers." },
    country: { akun: "ya", ss: "ya", ket: "Akun: minimal 100 followers." },
    city: { akun: "ya", ss: "ya", ket: "Akun: minimal 100 followers." },
    active: { akun: "ya", ss: "sebagian", ket: "Screenshot: diperkirakan dari tinggi batang." },
  },
};
/** Jalur yang bisa mengisi satu data, mis. "File ekspor · Screenshot + AI". */
export const jalurOf = (p: "tiktok" | "instagram", key: string) => {
  const a = ASAL[p][key];
  return a ? JALUR.filter((j) => a[j.k]).map((j) => j.label) : [];
};
