import type { ImpAud, ImpDaily, ImpPost } from "./importer";

/** ada: terbaca penuh · kira: diperkirakan atau terkumpul pelan-pelan · tidak: belum ada */
export type Status = "ada" | "kira" | "tidak";
export interface Item { key: string; label: string; group: "Per video" | "Akun" | "Audiens"; status: Status; note?: string }

const any = (ps: ImpPost[], f: (p: ImpPost) => unknown) => ps.some((p) => { const v = f(p); return typeof v === "number" ? v > 0 : v !== undefined; });

/** Data TikTok yang dipakai dashboard, dan mana yang sudah ada di data pengguna (dari koneksi atau file). */
export function tiktokCoverage(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud): Item[] {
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
    { key: "saves", label: "Disimpan", group: "Per video", ...pv((p) => p.saves) },
    { key: "reach", label: "Jangkauan (penonton unik)", group: "Per video", ...pv((p) => p.reach) },
    { key: "profile", label: "Kunjungan profil", group: "Per video", ...(ds.some((d) => d.profileVisits) ? { status: "ada" as Status } : pv((p) => p.profileVisits)) },
    { key: "newf", label: "Followers baru dari video", group: "Per video", ...pv((p) => p.newFollowers) },
    { key: "watch", label: "Rata-rata durasi tonton", group: "Per video", ...pv((p) => p.avgWatchSec) },
    { key: "done", label: "Ditonton sampai habis", group: "Per video", ...pv((p) => p.completion) },
    { key: "followers", label: "Total followers", group: "Akun", status: s(snaps > 0) },
    {
      key: "dviews", label: "Views per hari", group: "Akun",
      status: ds.some((d) => d.views > 0) ? "ada" : has ? "kira" : "tidak",
      note: "diperkirakan dari tanggal unggah video",
    },
    {
      key: "dfollow", label: "Followers baru per hari", group: "Akun",
      status: ds.some((d) => d.follows !== undefined) ? "ada" : snaps > 0 ? "kira" : "tidak",
      note: "terkumpul dari catatan tiap sinkron, mulai hari terhubung",
    },
    { key: "age", label: "Umur", group: "Audiens", status: s(!!a?.age?.length) },
    { key: "gender", label: "Gender", group: "Audiens", status: s(!!a?.gender?.length) },
    { key: "country", label: "Negara", group: "Audiens", status: s(!!a?.countries?.length) },
    { key: "city", label: "Kota", group: "Audiens", status: s(!!a?.cities?.length) },
    { key: "active", label: "Jam aktif followers", group: "Audiens", status: s(!!a?.active?.length) },
    { key: "newv", label: "Penonton baru vs kembali", group: "Audiens", status: s(a?.newViewers !== undefined) },
  ];
}

/** File TikTok Studio yang berisi data yang masih kosong. */
export const SUMBER: Record<string, string> = {
  saves: "Konten", reach: "Konten", profile: "Ikhtisar", newf: "Konten", watch: "Konten", done: "Konten",
  dviews: "Ikhtisar", dfollow: "Pengikut", age: "Penonton", gender: "Pengikut", country: "Pengikut", city: "Penonton", active: "Pengikut", newv: "Penonton",
};

/** Data Instagram yang dipakai dashboard, dan mana yang sudah terbaca. */
export function instagramCoverage(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud): Item[] {
  const ps = posts.filter((p) => p.platform === "instagram");
  const ds = daily.filter((d) => d.platform === "instagram");
  const a = aud.instagram;
  const has = ps.length > 0;
  const s = (ok: boolean): Status => (ok ? "ada" : "tidak");
  const reels = ps.filter((p) => /reel/i.test(p.format ?? ""));
  return [
    { key: "title", label: "Caption dan tagar", group: "Per video", status: s(has) },
    { key: "date", label: "Waktu unggah", group: "Per video", status: s(has) },
    { key: "likes", label: "Suka", group: "Per video", status: s(any(ps, (p) => p.likes)) },
    { key: "comments", label: "Komentar", group: "Per video", status: s(any(ps, (p) => p.comments)) },
    { key: "views", label: "Views", group: "Per video", status: s(any(ps, (p) => p.views)) },
    { key: "reach", label: "Jangkauan (akun unik)", group: "Per video", status: s(any(ps, (p) => p.reach)) },
    { key: "shares", label: "Dibagikan", group: "Per video", status: s(any(ps, (p) => p.shares)) },
    { key: "saves", label: "Disimpan", group: "Per video", status: s(any(ps, (p) => p.saves)) },
    { key: "profile", label: "Kunjungan profil", group: "Per video", status: s(any(ps, (p) => p.profileVisits)) },
    { key: "newf", label: "Followers baru dari postingan", group: "Per video", status: s(any(ps, (p) => p.newFollowers)) },
    ...(reels.length ? [{ key: "watch", label: "Rata-rata durasi tonton Reels", group: "Per video" as const, status: s(any(reels, (p) => p.avgWatchSec)) }] : []),
    { key: "followers", label: "Total followers", group: "Akun", status: s(ds.some((d) => d.followers)) },
    { key: "dreach", label: "Jangkauan per hari", group: "Akun", status: s(ds.some((d) => (d.reach ?? 0) > 0)) },
    { key: "dfollow", label: "Followers baru per hari", group: "Akun", status: s(ds.some((d) => d.follows !== undefined)) },
    { key: "age", label: "Umur", group: "Audiens", status: s(!!a?.age?.length) },
    { key: "gender", label: "Gender", group: "Audiens", status: s(!!a?.gender?.length) },
    { key: "country", label: "Negara", group: "Audiens", status: s(!!a?.countries?.length) },
    { key: "city", label: "Kota", group: "Audiens", status: s(!!a?.cities?.length) },
    { key: "active", label: "Jam aktif followers", group: "Audiens", status: s(!!a?.active?.length) },
  ];
}
