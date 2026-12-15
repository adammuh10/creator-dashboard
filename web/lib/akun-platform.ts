// Satu akun Kreatorku = satu akun TikTok dan satu akun Instagram. Mencegah data dari akun lain
// (misalnya akun TikTok orang lain yang kebetulan sedang login di browser) tercampur ke dashboard.
import type { ImpDaily, ImpPost } from "./importer";
import type { Platform } from "./types";

export interface AkunPlatform {
  /** id tetap dari platform (open_id TikTok / id akun Instagram) */
  id?: string;
  username: string;
}
export type Pemilik = Partial<Record<"tiktok" | "instagram", AkunPlatform>>;

export const rapiHandle = (u: string) => u.trim().replace(/^@/, "").toLowerCase();
export function samaAkun(a: AkunPlatform, b: AkunPlatform) {
  if (a.id && b.id) return a.id === b.id;
  return rapiHandle(a.username) === rapiHandle(b.username);
}

/** Akun asal sebuah postingan: dari kolom akun (sinkron), atau dari link TikTok di kuncinya (file ekspor/sinkron lama). */
export function akunPost(p: ImpPost): string | null {
  if (p.akun) return rapiHandle(p.akun);
  const m = p.platform === "tiktok" ? p.k.match(/tiktok\.com\/@([^/?#|]+)/i) : null;
  return m ? rapiHandle(decodeURIComponent(m[1])) : null;
}

/** Akun-akun yang ditemukan di data satu platform, beserta jumlah postingannya (terbanyak dulu). */
export function akunDiData(posts: ImpPost[], p: Platform): { username: string; n: number }[] {
  const m = new Map<string, number>();
  for (const x of posts) {
    if (x.platform !== p) continue;
    const a = akunPost(x);
    if (a) m.set(a, (m.get(a) ?? 0) + 1);
  }
  return [...m.entries()].map(([username, n]) => ({ username, n })).sort((a, b) => b.n - a.n);
}

export type HasilCek =
  | { ok: true }
  /** akun yang baru ditarik beda dengan pemilik data */
  | { ok: false; jenis: "beda"; lama: AkunPlatform; baru: AkunPlatform }
  /** data lama sudah tercampur beberapa akun dan pemiliknya belum dipilih */
  | { ok: false; jenis: "campur"; akun: string[]; baru: AkunPlatform };

/** Boleh digabung? Pemilik yang tersimpan dipakai dulu; kalau belum ada, ditebak dari data yang sudah ada. */
export function cekAkun(p: "tiktok" | "instagram", baru: AkunPlatform | undefined, pemilik: Pemilik, posts: ImpPost[]): HasilCek {
  if (!baru?.username) return { ok: true };
  const lama = pemilik[p];
  if (lama) return samaAkun(lama, baru) ? { ok: true } : { ok: false, jenis: "beda", lama, baru };
  const ada = akunDiData(posts, p).map((x) => x.username);
  if (ada.length > 1) return { ok: false, jenis: "campur", akun: ada, baru };
  if (ada.length === 1 && ada[0] !== rapiHandle(baru.username)) return { ok: false, jenis: "beda", lama: { username: ada[0] }, baru };
  return { ok: true };
}

/** Buang postingan dari akun selain `simpan`, plus angka followers harian hasil sinkron akun itu. */
export function sisakanAkun(posts: ImpPost[], daily: ImpDaily[], p: Platform, simpan: string) {
  const s = rapiHandle(simpan);
  const buang = new Set<string>();
  const postsBaru = posts.filter((x) => {
    if (x.platform !== p) return true;
    const a = akunPost(x);
    if (!a || a === s) return true;
    buang.add(a);
    return false;
  });
  // followers harian dari sinkron (baris tanpa views) ikut dibuang kalau berasal dari akun lain;
  // baris lama tanpa tanda akun dari 2 hari terakhir juga dibuang, nanti diisi lagi oleh sinkron berikutnya
  const batas = new Date(Date.now() - 2 * 86400e3).toISOString().slice(0, 10);
  const dailyBaru = daily.flatMap((d) => {
    if (d.platform !== p || d.followers === undefined || d.views) return [d];
    const a = d.akun ? rapiHandle(d.akun) : null;
    if (a ? a !== s : d.date >= batas && buang.size > 0) {
      const { followers: _f, akun: _a, ...rest } = d;
      void _f; void _a;
      return Object.keys(rest).length > 2 ? [rest as ImpDaily] : [];
    }
    return [d];
  });
  return { posts: postsBaru, daily: dailyBaru, dibuang: [...buang] };
}
