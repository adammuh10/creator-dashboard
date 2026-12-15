"use client";
// Sisi browser untuk "Hubungkan akun": memanggil /api/connect/* dan mengubah
// data dari TikTok/Instagram ke format yang sama dengan hasil impor file.
import type { InstagramData, Prov, TikTokData } from "./connect-server";
import type { AkunPlatform } from "./akun-platform";
import { gabungTotal, kalender, POTONG, type Potong, type TotalPart } from "./ig-pure";
import { cleanTitle, type AudPart, type ImpDaily, type ImpPost } from "./importer";
import type { AkunKey, Periode } from "./periode";
import { supabase } from "./supabase";
import type { Format, Share } from "./types";
import { lokal as lokalBahasa } from "./lokal";

export type { Prov };
export interface ConnInfo {
  username: string;
  avatar?: string;
  connectedAt: string;
  syncedAt?: string;
}
export interface ConnStatus {
  enabled: Partial<Record<Prov, boolean>>;
  connections: Partial<Record<Prov, ConnInfo>>;
}

async function auth(): Promise<Record<string, string>> {
  const { data } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}
async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const headers: Record<string, string> = await auth();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const r = await fetch(path, { method, headers, cache: "no-store", body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Tidak bisa menghubungi server. Coba lagi.");
  return j as T;
}

export const connStatus = () => call<ConnStatus>("/api/connect");
export async function mulaiHubung(p: Prov) {
  const { url } = await call<{ url: string }>(`/api/connect/${p}`, "POST");
  window.location.href = url;
}
export const putuskan = (p: Prov) => call<{ ok: boolean }>(`/api/connect/${p}`, "DELETE");

export interface Hasil {
  posts: ImpPost[];
  daily: ImpDaily[];
  aud?: AudPart;
  /** total akun per rentang persis (Instagram 7 & 30 hari) */
  periode?: Periode[];
  ringkas: string;
  /** data yang tidak dikirim platform pada sinkron ini */
  kosong?: string[];
  /** alasan penolakan dari platform */
  galat?: string[];
  /** akun TikTok/Instagram asal data ini */
  akun?: AkunPlatform;
}

/** Naikkan kalau sinkron menarik data baru: sinkron otomatis langsung jalan lagi, tanpa menunggu 6 jam. */
export const VERSI_SINKRON: Record<Prov, number> = { tiktok: 1, instagram: 4 };
export interface InfoSinkron { v: number; at: string; kosong: string[]; galat: string[] }
const KUNCI_INFO = "cd-sync-info";
export function infoSinkron(): Partial<Record<Prov, InfoSinkron>> {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_INFO) || "{}");
  } catch {
    return {};
  }
}
export function simpanInfo(p: Prov, h: Hasil) {
  try {
    localStorage.setItem(KUNCI_INFO, JSON.stringify({ ...infoSinkron(), [p]: { v: VERSI_SINKRON[p], at: new Date().toISOString(), kosong: h.kosong ?? [], galat: h.galat ?? [] } }));
  } catch {}
}
export async function tarikData(p: Prov): Promise<Hasil> {
  if (p === "instagram") return dariInstagram(await tarikInstagram());
  const d = await call<TikTokData>(`/api/connect/${p}/sync?tz=${new Date().getTimezoneOffset()}`, "POST");
  return dariTikTok(d);
}

/**
 * Instagram ditarik per bagian: tiap panggilan ke server dibatasi jumlah permintaannya (Cloudflare),
 * jadi postingan, total per rentang, dan data harian diminta terpisah lalu digabung di sini.
 */
async function tarikInstagram(): Promise<InstagramData> {
  const tz = new Date().getTimezoneOffset();
  const url = (bagian: string, extra = "") => `/api/connect/instagram/sync?tz=${tz}&bagian=${bagian}${extra}`;
  const d = await call<InstagramData>(url("akun"), "POST");
  const galat = [...d.galat];

  // insight per postingan: kirim 20 postingan per panggilan, ulangi yang belum sempat diproses
  const mediaM: Record<string, Record<string, number>> = {};
  const tarikMedia = async (items: { id: string; product?: string }[]) => {
    let antre = items;
    for (let n = 0; antre.length && n < 12; n++) {
      const r = await call<{ m: Record<string, Record<string, number>>; sisa: typeof items }>(url("media"), "POST", { items: antre });
      Object.assign(mediaM, r.m);
      if (r.sisa.length === antre.length) break; // tidak ada kemajuan
      antre = r.sisa;
    }
  };
  const semua = d.media.map((x) => ({ id: x.id, product: x.productType }));
  const kelompok = Array.from({ length: Math.ceil(semua.length / 20) }, (_, i) => semua.slice(i * 20, i * 20 + 20));

  const [, totals, harian] = await Promise.all([
    // 3 kelompok sekaligus supaya cepat tapi tidak membebani Instagram
    (async () => {
      for (let i = 0; i < kelompok.length; i += 3) await Promise.all(kelompok.slice(i, i + 3).map(tarikMedia));
    })(),
    Promise.all(POTONG.map((x) => call<TotalPart & { galat: string[] }>(url("total", `&potong=${x}`), "POST"))).then((ts) => {
      ts.forEach((t) => galat.push(...t.galat));
      return gabungTotal(kalender(tz), Object.fromEntries(POTONG.map((x, i) => [x, ts[i]])) as unknown as Record<Potong, TotalPart>);
    }),
    Promise.all([0, 15].map((dari) => call<{ harian: InstagramData["harian"]; galat: string[] }>(url("harian", `&dari=${dari}&n=15`), "POST"))).then((hs) => {
      hs.forEach((h) => galat.push(...h.galat));
      return hs.flatMap((h) => h.harian);
    }),
  ]);

  await call(url("selesai", `&username=${encodeURIComponent(d.profile.username || "")}`), "POST").catch(() => {});
  const unik = [...new Map(galat.map((g) => [g.split(":")[0], g])).values()].slice(0, 10);
  return { ...d, media: d.media.map((x) => ({ ...x, m: mediaM[x.id] ?? {} })), totals, harian, galat: unik };
}

/* ---------- Konversi ---------- */
const pad = (n: number) => String(n).padStart(2, "0");
const lokal = (t: Date) => ({ date: `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`, hour: t.getHours() });
const hariIni = () => lokal(new Date()).date;

function judul(caption: string, date: string) {
  const { title, tags } = cleanTitle(caption);
  return { title: title || (tags.length ? tags.map((t) => `#${t}`).join(" ") : `Postingan ${date}`), tags };
}

export function dariTikTok(d: TikTokData): Hasil {
  const posts: ImpPost[] = d.videos
    .filter((v) => v.createTime > 0)
    .map((v) => {
      const t = lokal(new Date(v.createTime * 1000));
      const { title, tags } = judul(v.caption, t.date);
      return {
        // sama dengan kunci hasil impor file Content.csv, supaya tidak dobel
        k: `tiktok|https://www.tiktok.com/@${d.profile.username}/video/${v.id}`,
        akun: d.profile.username,
        tags,
        platform: "tiktok",
        title,
        date: t.date,
        hour: t.hour,
        format: "Video",
        durationSec: v.duration || undefined,
        views: v.views,
        likes: v.likes,
        comments: v.comments,
        shares: v.shares,
        saves: 0,
        cover: v.cover,
      };
    });
  const daily: ImpDaily[] = d.profile.followers ? [{ platform: "tiktok", date: hariIni(), views: 0, followers: d.profile.followers, akun: d.profile.username }] : [];
  return { akun: { id: d.profile.id, username: d.profile.username }, posts, daily, ringkas: `${d.profile.videos && d.profile.videos > posts.length ? `${posts.length} dari ${d.profile.videos} video (sisanya privat/draft)` : `${posts.length} video`}${d.profile.followers ? ` · ${d.profile.followers.toLocaleString(lokalBahasa())} followers` : ""}` };
}

const IG_FORMAT = (mediaType: string, product?: string): Format =>
  product === "REELS" ? "Reels" : mediaType === "CAROUSEL_ALBUM" ? "Carousel" : mediaType === "VIDEO" ? "Video" : "Foto";

const NEGARA: Record<string, string> = {
  ID: "Indonesia", MY: "Malaysia", SG: "Singapura", VN: "Vietnam", TW: "Taiwan", US: "Amerika Serikat", PH: "Filipina", TH: "Thailand",
  JP: "Jepang", KR: "Korea Selatan", SA: "Arab Saudi", AE: "Uni Emirat Arab", AU: "Australia", GB: "Inggris", HK: "Hong Kong", IN: "India",
  BN: "Brunei", TL: "Timor Leste", NL: "Belanda", DE: "Jerman", CN: "Tiongkok", CA: "Kanada", FR: "Prancis", QA: "Qatar",
};
function shares(rows: { label: string; value: number }[] | undefined, map: (l: string) => string): Share[] | undefined {
  if (!rows?.length) return undefined;
  const m = new Map<string, number>();
  for (const r of rows) {
    const l = map(r.label);
    if (l) m.set(l, (m.get(l) ?? 0) + r.value);
  }
  const total = [...m.values()].reduce((a, b) => a + b, 0) || 1;
  return [...m.entries()].map(([label, v]) => ({ label, pct: v / total })).sort((a, b) => b.pct - a.pct);
}

export function dariInstagram(d: InstagramData): Hasil {
  const posts: ImpPost[] = d.media
    .filter((x) => x.timestamp && x.productType !== "STORY")
    .map((x) => {
      const t = lokal(new Date(x.timestamp));
      const { title, tags } = judul(x.caption, t.date);
      const m = x.m;
      return {
        k: `instagram|${x.permalink || x.id}`,
        akun: d.profile.username,
        tags,
        platform: "instagram",
        title,
        date: t.date,
        hour: t.hour,
        format: IG_FORMAT(x.mediaType, x.productType),
        views: m.views ?? m.reach ?? 0,
        reach: m.reach,
        likes: x.likes,
        comments: x.comments,
        shares: m.shares ?? 0,
        saves: m.saved ?? 0,
        profileVisits: m.profile_visits,
        newFollowers: m.follows,
        avgWatchSec: m.ig_reels_avg_watch_time ? m.ig_reels_avg_watch_time / 1000 : undefined,
        cover: x.cover,
      };
    });

  // nilai harian: end_time = akhir periode, jadi tanggalnya hari sebelumnya
  const byDate = new Map<string, ImpDaily>();
  const at = (end: string) => {
    const date = lokal(new Date(new Date(end).getTime() - 12 * 3600 * 1000)).date;
    if (!byDate.has(date)) byDate.set(date, { platform: "instagram", date, views: 0 });
    return byDate.get(date)!;
  };
  // hari yang belum selesai di Instagram (end_time masih di depan) belum punya angka final: dilewati, bukan ditulis 0
  const selesai = (v: { end: string }) => new Date(v.end).getTime() <= Date.now();
  const hapus = null as unknown as undefined; // dihapus saat digabung (mergeDaily)
  for (const v of d.series.reach) at(v.end).reach = selesai(v) ? v.value : hapus;
  for (const v of d.series.follower_count) at(v.end).follows = selesai(v) ? v.value : hapus;
  for (const h of d.harian ?? []) {
    if (!byDate.has(h.date)) byDate.set(h.date, { platform: "instagram", date: h.date, views: 0 });
    const row = byDate.get(h.date)!;
    if (h.views !== undefined) row.views = h.views;
    if (h.interactions !== undefined) row.interactions = h.interactions;
  }
  const daily = [...byDate.values()];
  if (d.profile.followers) {
    const today = hariIni();
    const t = daily.find((x) => x.date === today);
    if (t) Object.assign(t, { followers: d.profile.followers, akun: d.profile.username });
    else daily.push({ platform: "instagram", date: today, views: 0, followers: d.profile.followers, akun: d.profile.username });
  }

  const aud: AudPart = {};
  const age = shares(d.demographics.age, (l) => l.replace(/\s*-\s*/, "–"));
  const gender = shares(d.demographics.gender, (l) => (/^f/i.test(l) ? "Perempuan" : /^m/i.test(l) ? "Laki-laki" : "Lainnya"));
  const countries = shares(d.demographics.country, (l) => NEGARA[l.toUpperCase()] ?? l);
  const cities = shares(d.demographics.city, (l) => l.split(",")[0].trim());
  if (age) aud.age = age;
  if (gender) aud.gender = gender;
  if (countries) aud.countries = countries.slice(0, 12);
  if (cities) aud.cities = cities.slice(0, 12);
  if (d.online.length) {
    // rata-rata followers online per hari (Senin..Minggu) dan jam, lalu dinormalkan ke 0..1
    const sum = Array.from({ length: 7 }, () => new Array(24).fill(0));
    const cnt = Array.from({ length: 7 }, () => new Array(24).fill(0));
    for (const o of d.online) {
      const day = (new Date(new Date(o.end).getTime() - 12 * 3600 * 1000).getDay() + 6) % 7;
      for (const [h, v] of Object.entries(o.hours)) {
        const hh = Number(h);
        if (hh >= 0 && hh < 24) {
          sum[day][hh] += Number(v) || 0;
          cnt[day][hh] += 1;
        }
      }
    }
    const avg = sum.map((r, i) => r.map((v, j) => (cnt[i][j] ? v / cnt[i][j] : 0)));
    const max = Math.max(...avg.flat());
    if (max > 0) aud.active = avg.map((r) => r.map((v) => v / max));
  }

  const periode = (d.totals ?? []).map(periodeIG).filter((x): x is Periode => !!x);
  // yang tidak dikirim Instagram kali ini, ditulis dengan nama yang dipakai di dashboard
  const t7 = periode.find((x) => x.days === 7);
  const kosong = [
    !t7 ? "total 7 hari (views, interaksi, kunjungan profil)" : t7.akun.profileVisits === undefined ? "kunjungan profil" : "",
    ...[14, 30, 60, 90].filter((n) => !periode.some((x) => x.days === n)).map((n) => `total ${n} hari`),
    (d.harian ?? []).length < 7 ? "views per hari" : "",
    !d.series.follower_count.length ? "followers baru per hari" : "",
    t7 && t7.akun.follows === undefined ? "follow/unfollow" : "",
    !aud.age && !aud.gender ? "umur dan gender" : "",
    !aud.active ? "jam aktif followers" : "",
  ].filter(Boolean);
  const parts = [
    `${posts.length} postingan`,
    d.profile.followers ? `${d.profile.followers.toLocaleString(lokalBahasa())} followers` : "",
    periode.length ? `total ${periode.map((x) => x.days).join(" & ")} hari` : "",
    aud.age || aud.gender ? "demografi" : "",
  ].filter(Boolean);
  return { akun: { id: d.profile.id, username: d.profile.username }, posts, daily, aud: Object.keys(aud).length ? aud : undefined, periode: periode.length ? periode : undefined, ringkas: parts.join(" · "), kosong, galat: d.galat ?? [] };
}

/* ---------- Total akun Instagram → rentang tersimpan (sama seperti angka dari screenshot Insight) ---------- */
const IG_AKUN: Record<string, AkunKey> = {
  views: "views", reach: "viewers", total_interactions: "interactions", likes: "likes", comments: "comments", shares: "shares",
  saves: "saves", replies: "replies", reposts: "reposts", profile_views: "profileVisits", profile_links_taps: "linkTaps",
};
// Kunci lain dari Instagram (mis. DEFAULT_DO_NOT_USE) bukan jenis konten, jadi dibuang.
const IG_TIPE: Record<string, string> = { REEL: "Reels", STORY: "Stories", POST: "Posts", CAROUSEL_CONTAINER: "Posts", CAROUSEL_ITEM: "Posts", AD: "Iklan", LIVE: "Live" };
function perTipe(n: Record<string, number>) {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(n)) if (v > 0 && IG_TIPE[k]) out[IG_TIPE[k]] = (out[IG_TIPE[k]] ?? 0) + v;
  return Object.keys(out).length ? out : undefined;
}
function periodeIG(t: InstagramData["totals"][number]): Periode | null {
  const akun: Partial<Record<AkunKey, number>> = {};
  for (const [k, v] of Object.entries(t.m)) if (IG_AKUN[k]) akun[IG_AKUN[k]] = v;
  // follow_type: FOLLOWER = akun yang mulai mengikuti, NON_FOLLOWER = berhenti mengikuti
  if (t.follow.FOLLOWER !== undefined) akun.follows = t.follow.FOLLOWER;
  if (t.follow.NON_FOLLOWER !== undefined) akun.unfollows = t.follow.NON_FOLLOWER;
  if (akun.follows !== undefined && akun.unfollows !== undefined) akun.netFollowers = akun.follows - akun.unfollows;
  if (t.viewsFollow.FOLLOWER !== undefined) akun.followerViews = t.viewsFollow.FOLLOWER;
  if (t.viewsFollow.NON_FOLLOWER !== undefined) akun.nonFollowerViews = t.viewsFollow.NON_FOLLOWER;
  const viewsByType = perTipe(t.viewsType);
  const interactionsByType = perTipe(t.interType);
  if (!Object.keys(akun).length && !viewsByType && !interactionsByType) return null;
  return {
    id: `ig-sinkron-${t.days}-${t.end}`,
    platform: "instagram",
    start: t.start,
    end: t.end,
    days: t.days,
    savedAt: hariIni(),
    akun,
    sinkron: Object.keys(akun) as AkunKey[],
    ...(viewsByType ? { viewsByType } : {}),
    ...(interactionsByType ? { interactionsByType } : {}),
  };
}
