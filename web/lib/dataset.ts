// Kumpulan data yang sedang dipakai grafik: data contoh (mode demo) atau
// data impor milik pengguna. Fungsi di lib/data.ts membaca dari DS.
import { AUDIENCE, DAILY, DAYS, LAST_DATE_UTC, LIVES, POSTS, STORIES, YT_REVENUE } from "./demo";
import type { Audience, Daily, Live, Platform, Post, Story, YtRevenue } from "./types";

export interface Dataset {
  posts: Post[];
  daily: Daily[];
  audience: Partial<Record<Platform, Audience>>;
  stories: Story[];
  lives: Live[];
  revenue: YtRevenue | null;
  days: number;
  last: number; // tanggal terakhir (UTC ms) = indeks hari days-1
  platforms: Platform[]; // platform yang punya data
  demo: boolean;
  /** platform yang views hariannya dihitung dari postingan (menurut tanggal unggah), bukan dari file harian */
  derived?: Platform[];
  /**
   * Sumber tiap metrik per platform. "harian": angka per hari dari file/akun, hanya pada hari di `hari`.
   * "postingan": dijumlah dari postingan menurut tanggal unggah (angka seumur postingan, bukan per hari).
   * Tidak ada (data contoh): dianggap lengkap.
   */
  sumber?: Partial<Record<Platform, Partial<Record<Metrik, Sumber>>>>;
  /** metrik yang tidak ada di file impor mana pun */
  missing?: ("reach" | "profileVisits" | "saves" | "follows")[];
  /** target bulanan yang diisi pengguna (0/kosong = otomatis) */
  target?: Target;
}
export type Metrik = "views" | "reach" | "interactions" | "profileVisits" | "follows" | "net";
/** bersih (khusus net): angka follow/unfollow sebenarnya selisih total followers per hari, bukan jumlah follow dan unfollow terpisah */
export type Sumber = { jenis: "harian"; hari: Set<number>; bersih?: boolean } | { jenis: "postingan" };

export interface Target {
  views?: number;
  followers?: number;
  posts?: number;
}

export const DEMO: Dataset = {
  posts: POSTS,
  daily: DAILY,
  audience: AUDIENCE,
  stories: STORIES,
  lives: LIVES,
  revenue: YT_REVENUE,
  days: DAYS,
  last: LAST_DATE_UTC,
  platforms: ["tiktok", "instagram"],
  demo: true,
};

export let DS: Dataset = DEMO;
export function setDataset(d: Dataset) {
  DS = d;
}
/** Jalankan fn dengan dataset tertentu (mis. landing page selalu pakai contoh). */
export function withDataset<T>(d: Dataset, fn: () => T): T {
  const prev = DS;
  DS = d;
  try {
    return fn();
  } finally {
    DS = prev;
  }
}

export const dateOf = (day: number) => new Date(DS.last - (DS.days - 1 - day) * 86400000);
/** 0 = Senin ... 6 = Minggu */
export const weekday = (day: number) => (dateOf(day).getUTCDay() + 6) % 7;
export const hasData = (ps: Platform[]) => DS.posts.some((p) => ps.includes(p.platform)) || DS.daily.some((d) => ps.includes(d.platform) && (d.views || d.follows || d.followers));
