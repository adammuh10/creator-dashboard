export type Platform = "tiktok" | "instagram" | "youtube" | "facebook";
export type PlatformFilter = Platform | "all";
/** Jumlah hari: 7, 30, 90, 365, atau seluruh data (ds.days). */
export type Period = number;

export type Format =
  | "Video"
  | "Reels"
  | "Carousel"
  | "Foto"
  | "Shorts"
  | "Video panjang";

export interface Post {
  id: string;
  platform: Platform;
  title: string;
  topic: string;
  format: Format;
  day: number; // index hari dari awal data (0 = 90 hari lalu)
  hour: number;
  durationSec?: number;
  views: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  profileVisits: number;
  newFollowers: number;
  followersShare?: number; // porsi views dari followers (0..1), kalau ada di file
  avgWatchSec?: number;
  completion?: number; // ditonton sampai habis (0..1)
  retention?: number[]; // 21 titik, 0..1
  sources: { label: string; pct: number }[];
  impressions?: number; // YouTube
  ctr?: number; // YouTube
  cover?: string; // gambar sampul dari koneksi akun (bisa kedaluwarsa)
  link?: string; // tautan ke postingan aslinya
}

export interface Daily {
  day: number;
  platform: Platform;
  views: number;
  reach: number;
  profileVisits: number;
  linkTaps: number;
  follows: number;
  unfollows: number;
  followers: number;
  interactions: number;
  /** rincian interaksi per hari (file Overview TikTok / ekspor harian), kalau ada */
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
}

export interface Story {
  id: string;
  day: number;
  title: string;
  views: number;
  reach: number;
  forward: number;
  back: number;
  exits: number;
  nextStory: number;
  replies: number;
  linkClicks: number;
  stickerTaps: number;
}

export interface Live {
  id: string;
  day: number;
  title: string;
  durationMin: number;
  views: number;
  uniqueViewers: number;
  peak: number;
  avgWatchMin: number;
  newFollowers: number;
  comments: number;
  gifters: number;
  diamonds: number;
}

export interface Share {
  label: string;
  pct: number;
}

export interface Audience {
  platform: Platform;
  followers: number;
  gender: Share[];
  age: Share[];
  countries: Share[];
  cities: Share[];
  active: number[][]; // 7 hari x 24 jam, 0..1
  newViewers?: number; // porsi penonton baru (0..1)
  interests?: string[];
  languages?: Share[];
  subscriberWatch?: number; // YouTube: porsi waktu tonton dari subscriber
  /** TikTok: audiens tab Penonton. Data utama di atas = pengikut (followers). */
  penonton?: Omit<Audience, "penonton">;
}

export interface YtRevenue {
  revenue: number;
  rpm: number;
  cpm: number;
  premium: number;
}
