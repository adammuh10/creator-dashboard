// Membaca file ekspor (CSV / Excel) dari TikTok Studio, Meta Business Suite
// (Instagram & Facebook), dan YouTube Studio, lalu menyusunnya jadi dataset.
import type { Dataset } from "./dataset";
import type { Audience, Daily, Format, Platform, Post, Share } from "./types";

export type Kind = "posts" | "daily" | "age" | "gender" | "countries" | "cities";
export const KIND_LABEL: Record<Kind, string> = {
  posts: "Per postingan",
  daily: "Harian (overview)",
  age: "Audiens: umur",
  gender: "Audiens: gender",
  countries: "Audiens: negara",
  cities: "Audiens: kota",
};

export interface ImpPost {
  k: string;
  platform: Platform;
  title: string;
  date: string; // YYYY-MM-DD
  hour: number;
  format: Format;
  durationSec?: number;
  views: number;
  reach?: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  profileVisits?: number;
  newFollowers?: number;
  avgWatchSec?: number;
  completion?: number;
  impressions?: number;
  ctr?: number;
}
export interface ImpDaily {
  platform: Platform;
  date: string;
  views: number;
  reach?: number;
  interactions?: number;
  profileVisits?: number;
  follows?: number;
  unfollows?: number;
  followers?: number;
}
export type ImpAud = Partial<Record<Platform, Partial<Record<"age" | "gender" | "countries" | "cities", Share[]>>>>;

type Field =
  | "link" | "profileVisits" | "ctr" | "impressions" | "avgWatch" | "completion" | "watchHours" | "reach" | "views"
  | "likes" | "comments" | "shares" | "saves" | "unfollows" | "followers" | "newFollowers" | "interactions"
  | "duration" | "date" | "format" | "title";

const RULES: [RegExp, Field][] = [
  [/permalink|tautan|^link$|url|(post|video|content|konten) ?id$/i, "link"],
  [/profile (views|visits|activity)|kunjungan profil|tayangan profil/i, "profileVisits"],
  [/click.?through|\bctr\b|rasio klik/i, "ctr"],
  [/impression|impresi/i, "impressions"],
  [/average (watch|view) (time|duration)|avg\.? watch|rata.?rata (waktu|durasi)/i, "avgWatch"],
  [/watch(ed)? full|full video|completion|percentage viewed|selesai ditonton|ditonton sampai/i, "completion"],
  [/watch time|waktu tonton|total play time/i, "watchHours"],
  [/reach|jangkauan|accounts reached|unique viewers|penonton unik/i, "reach"],
  [/views|tayangan|plays|penayangan|ditonton|dilihat/i, "views"],
  [/likes?\b|suka|reactions?|reaksi/i, "likes"],
  [/comments?|komentar/i, "comments"],
  [/shares?\b|bagikan|dibagikan/i, "shares"],
  [/saves?\b|simpan|disimpan/i, "saves"],
  [/engagement|interactions?|interaksi/i, "interactions"],
  [/unfollow|berhenti mengikuti|subscribers lost/i, "unfollows"],
  [/^followers$|total followers|jumlah (pengikut|followers)|^pengikut$/i, "followers"],
  [/follow|pengikut|subscriber|pelanggan/i, "newFollowers"],
  [/duration|durasi|length|panjang/i, "duration"],
  [/date|time|tanggal|waktu|publish|diposting|dipublikasikan|^day$|^hari$/i, "date"],
  [/type|format|jenis/i, "format"],
  [/title|description|caption|judul|deskripsi|content|konten|video|post/i, "title"],
];

export function mapColumns(head: string[]): (Field | null)[] {
  const used = new Set<Field>();
  return head.map((h) => {
    const r = RULES.find(([re, f]) => !used.has(f) && re.test(h.trim()));
    if (!r) return null;
    used.add(r[1]);
    return r[1];
  });
}
export const FIELD_LABEL: Record<Field, string> = {
  link: "Link/ID", profileVisits: "Kunjungan profil", ctr: "CTR", impressions: "Impresi", avgWatch: "Rata-rata tonton",
  completion: "Ditonton habis", watchHours: "Waktu tonton", reach: "Jangkauan", views: "Views", likes: "Suka",
  comments: "Komentar", shares: "Bagikan", saves: "Simpan", unfollows: "Unfollow", followers: "Total followers",
  newFollowers: "Followers baru", interactions: "Interaksi", duration: "Durasi", date: "Tanggal", format: "Format", title: "Judul",
};

/* ---------- Membaca file ---------- */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const first = text.split("\n")[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : first.includes("\t") ? "\t" : ",";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((x) => x.replace(/^﻿/, "").trim())).filter((r) => r.some((x) => x));
}

export async function readFile(f: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(f.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    const rows = (await readSheet(f)) as unknown as unknown[][];
    return rows
      .map((r) => r.map((c: unknown) => (c instanceof Date ? c.toISOString().slice(0, 16).replace("T", " ") : c === null || c === undefined ? "" : String(c)).trim()))
      .filter((r) => r.some((x: string) => x));
  }
  if (/\.xls$/i.test(f.name)) throw new Error("Format .xls lama belum didukung. Simpan ulang sebagai .xlsx atau .csv.");
  return parseCsv(await f.text());
}

/** Lewati baris judul di atas tabel: ambil baris pertama yang punya ≥2 kolom terisi sebagai header. */
export function splitTable(rows: string[][]) {
  const hi = rows.findIndex((r) => r.filter((x) => x).length >= 2);
  const head = hi >= 0 ? rows[hi] : [];
  const body = rows.slice(hi + 1).filter((r) => !/^(total|jumlah|grand total)$/i.test((r[0] ?? "").trim()));
  return { head, body };
}

/* ---------- Angka, durasi, tanggal ---------- */
export function num(v: string | undefined): number | undefined {
  if (v === undefined) return undefined;
  let s = String(v).trim().toLowerCase().replace(/\s/g, "");
  if (!s || s === "-" || s === "–" || s === "n/a") return undefined;
  if (/^\d+:\d{2}(:\d{2})?$/.test(s)) return dur(s);
  let mult = 1;
  const pctSign = s.endsWith("%");
  s = s.replace(/%$/, "");
  const suf = s.match(/(k|rb|ribu|m|jt|juta)$/);
  if (suf) {
    mult = /k|rb|ribu/.test(suf[1]) ? 1e3 : 1e6;
    s = s.slice(0, -suf[1].length);
  }
  const hasC = s.includes(","), hasD = s.includes(".");
  if (hasC && hasD) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (hasC) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  else if (hasD && /^\d{1,3}(\.\d{3})+$/.test(s) && !suf) s = s.replace(/\./g, "");
  const n = Number(s.replace(/[^\d.-]/g, ""));
  if (!isFinite(n)) return undefined;
  return pctSign ? n / 100 : n * mult;
}
function dur(s: string) {
  const p = s.split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
}
const BULAN: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, agu: 8, agt: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, des: 12 };
export function parseDate(v: string): { date: string; hour: number } | null {
  const s = v.trim();
  if (!s) return null;
  const hour = Number(s.match(/(\d{1,2})[:.](\d{2})(?!\d)/)?.[1] ?? 12);
  let y = 0, m = 0, d = 0;
  let r = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (r) [y, m, d] = [+r[1], +r[2], +r[3]];
  else if ((r = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) {
    const a = +r[1], b = +r[2];
    y = +r[3];
    [d, m] = a > 12 ? [a, b] : b > 12 ? [b, a] : [a, b]; // ambigu: anggap tanggal/bulan (format Indonesia)
  } else if ((r = s.match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})/i))) [d, m, y] = [+r[1], BULAN[r[2].toLowerCase()] ?? 0, +r[3]];
  else if ((r = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i))) [m, d, y] = [BULAN[r[1].toLowerCase()] ?? 0, +r[2], +r[3]];
  if (!y || !m || !d || m > 12 || d > 31) return null;
  return { date: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, hour: Math.min(23, Math.max(0, hour)) };
}

/* ---------- Deteksi jenis file ---------- */
export function detectKind(head: string[], body: string[][]): Kind {
  const map = mapColumns(head);
  if (map.includes("title")) return "posts";
  if (map.includes("date") && (map.includes("views") || map.includes("followers") || map.includes("newFollowers") || map.includes("reach"))) return "daily";
  const labels = body.map((r) => (r[0] ?? "").toLowerCase());
  if (labels.some((l) => /\d{2}\s*[-–]\s*\d{2}|\d{2}\+/.test(l))) return "age";
  if (labels.some((l) => /female|male|perempuan|laki|wanita|pria/.test(l))) return "gender";
  return "countries";
}

function formatOf(platform: Platform, type: string, duration?: number): Format {
  const t = type.toLowerCase();
  if (platform === "tiktok") return "Video";
  if (platform === "youtube") return duration !== undefined && duration > 60 ? "Video panjang" : "Shorts";
  if (/carousel|album|slide/.test(t)) return "Carousel";
  if (/reel/.test(t)) return "Reels";
  if (/video|live/.test(t)) return "Video";
  if (/image|photo|foto|gambar|post|status/.test(t)) return "Foto";
  return platform === "instagram" ? "Reels" : "Video";
}

export function toPosts(platform: Platform, head: string[], body: string[][]): ImpPost[] {
  const map = mapColumns(head);
  const col = (r: string[], f: Field) => {
    const i = map.indexOf(f);
    return i >= 0 ? r[i] : undefined;
  };
  const out: ImpPost[] = [];
  for (const r of body) {
    const title = (col(r, "title") ?? "").replace(/\s+/g, " ").slice(0, 140);
    const dt = parseDate(col(r, "date") ?? "");
    const views = num(col(r, "views")) ?? num(col(r, "reach")) ?? num(col(r, "impressions"));
    if (!dt || views === undefined) continue;
    const durationSec = num(col(r, "duration"));
    let completion = num(col(r, "completion"));
    if (completion !== undefined && completion > 1) completion /= 100;
    let ctr = num(col(r, "ctr"));
    if (ctr !== undefined && ctr > 1) ctr /= 100;
    const watchH = num(col(r, "watchHours"));
    const avgWatch = num(col(r, "avgWatch")) ?? (watchH && views ? (watchH * 3600) / views : undefined);
    const link = col(r, "link");
    out.push({
      k: `${platform}|${link || `${title}|${dt.date}`}`,
      platform,
      title: title || `Postingan ${dt.date}`,
      date: dt.date,
      hour: dt.hour,
      format: formatOf(platform, col(r, "format") ?? "", durationSec),
      durationSec,
      views: Math.round(views),
      reach: num(col(r, "reach")),
      likes: num(col(r, "likes")) ?? 0,
      comments: num(col(r, "comments")) ?? 0,
      shares: num(col(r, "shares")) ?? 0,
      saves: num(col(r, "saves")) ?? 0,
      profileVisits: num(col(r, "profileVisits")),
      newFollowers: num(col(r, "newFollowers")),
      avgWatchSec: avgWatch,
      completion,
      impressions: num(col(r, "impressions")),
      ctr,
    });
  }
  return out;
}

export function toDaily(platform: Platform, head: string[], body: string[][]): ImpDaily[] {
  const map = mapColumns(head);
  const col = (r: string[], f: Field) => {
    const i = map.indexOf(f);
    return i >= 0 ? r[i] : undefined;
  };
  const out: ImpDaily[] = [];
  for (const r of body) {
    const dt = parseDate(col(r, "date") ?? "");
    if (!dt) continue;
    const likes = num(col(r, "likes")) ?? 0, comments = num(col(r, "comments")) ?? 0, shares = num(col(r, "shares")) ?? 0, saves = num(col(r, "saves")) ?? 0;
    out.push({
      platform,
      date: dt.date,
      views: num(col(r, "views")) ?? 0,
      reach: num(col(r, "reach")),
      interactions: num(col(r, "interactions")) ?? (likes + comments + shares + saves || undefined),
      profileVisits: num(col(r, "profileVisits")),
      follows: num(col(r, "newFollowers")),
      unfollows: num(col(r, "unfollows")),
      followers: num(col(r, "followers")),
    });
  }
  return out;
}

const GENDER: [RegExp, string][] = [[/female|perempuan|wanita|^f$/i, "Perempuan"], [/male|laki|pria|^m$/i, "Laki-laki"]];
export function toShares(kind: Kind, head: string[], body: string[][]): Share[] {
  const numIdx = head.findIndex((_, i) => i > 0 && body.some((r) => num(r[i]) !== undefined));
  if (numIdx < 0) return [];
  const raw = body
    .map((r) => {
      let label = (r[0] ?? "").trim();
      if (kind === "gender") label = GENDER.find(([re]) => re.test(label))?.[1] ?? "Lainnya";
      if (kind === "age") label = label.replace(/\s*-\s*/, "–").replace(/\s*(tahun|years?)\s*/i, "");
      return { label, v: num(r[numIdx]) ?? 0 };
    })
    .filter((x) => x.label && x.v > 0);
  const merged = new Map<string, number>();
  for (const x of raw) merged.set(x.label, (merged.get(x.label) ?? 0) + x.v);
  const total = [...merged.values()].reduce((a, b) => a + b, 0) || 1;
  return [...merged.entries()].map(([label, v]) => ({ label, pct: v / total })).sort((a, b) => b.pct - a.pct);
}

/* ---------- Gabung ke penyimpanan ---------- */
export function mergePosts(prev: ImpPost[], add: ImpPost[]) {
  const m = new Map(prev.map((p) => [p.k, p]));
  for (const p of add) m.set(p.k, p);
  return [...m.values()];
}
export function mergeDaily(prev: ImpDaily[], add: ImpDaily[]) {
  const m = new Map(prev.map((d) => [`${d.platform}|${d.date}`, d]));
  for (const d of add) m.set(`${d.platform}|${d.date}`, { ...m.get(`${d.platform}|${d.date}`), ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) } as ImpDaily);
  return [...m.values()];
}

/* ---------- Susun dataset dari data impor ---------- */
const DAYS = 90;
const utc = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

export function buildDataset(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud): Dataset {
  const dates = [...posts.map((p) => p.date), ...daily.map((d) => d.date)];
  const now = new Date();
  const last = dates.length ? Math.max(...dates.map(utc)) : Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayOf = (iso: string) => DAYS - 1 - Math.round((last - utc(iso)) / 86400000);
  const platforms = (["tiktok", "instagram", "youtube", "facebook"] as Platform[]).filter(
    (p) => posts.some((x) => x.platform === p) || daily.some((x) => x.platform === p) || aud[p],
  );

  const P: Post[] = posts
    .map((p) => ({ ...p, day: dayOf(p.date) }))
    .filter((p) => p.day >= 0 && p.day < DAYS)
    .map((p) => ({
      id: p.k,
      platform: p.platform,
      title: p.title,
      topic: "Lainnya",
      format: p.format,
      day: p.day,
      hour: p.hour,
      durationSec: p.durationSec,
      views: p.views,
      reach: p.reach ?? p.views,
      likes: p.likes,
      comments: p.comments,
      shares: p.shares,
      saves: p.saves,
      profileVisits: p.profileVisits ?? 0,
      newFollowers: p.newFollowers ?? 0,
      avgWatchSec: p.avgWatchSec,
      completion: p.completion,
      sources: [],
      impressions: p.impressions,
      ctr: p.ctr,
    }));

  const D: Daily[] = [];
  for (const pl of platforms) {
    const own = new Map(daily.filter((d) => d.platform === pl).map((d) => [dayOf(d.date), d]));
    const fromPosts = !own.size;
    let followers = 0;
    for (let day = 0; day < DAYS; day++) {
      const ps = P.filter((p) => p.platform === pl && p.day === day);
      const o = own.get(day);
      const views = fromPosts ? ps.reduce((a, p) => a + p.views, 0) : (o?.views ?? 0);
      const inter = fromPosts ? ps.reduce((a, p) => a + p.likes + p.comments + p.shares + p.saves, 0) : (o?.interactions ?? 0);
      const follows = fromPosts ? ps.reduce((a, p) => a + p.newFollowers, 0) : (o?.follows ?? 0);
      if (o?.followers) followers = o.followers;
      D.push({
        day,
        platform: pl,
        views,
        reach: fromPosts ? ps.reduce((a, p) => a + p.reach, 0) : (o?.reach ?? views),
        profileVisits: fromPosts ? ps.reduce((a, p) => a + p.profileVisits, 0) : (o?.profileVisits ?? 0),
        linkTaps: 0,
        follows,
        unfollows: o?.unfollows ?? 0,
        followers,
        interactions: inter,
      });
    }
  }

  const audience: Dataset["audience"] = {};
  for (const pl of platforms) {
    const a = aud[pl];
    if (!a) continue;
    const lastF = D.filter((d) => d.platform === pl && d.followers > 0).at(-1)?.followers ?? 0;
    const A: Audience = { platform: pl, followers: lastF, gender: a.gender ?? [], age: a.age ?? [], countries: a.countries ?? [], cities: a.cities ?? [], active: Array.from({ length: 7 }, () => new Array(24).fill(0)) };
    audience[pl] = A;
  }

  return { posts: P, daily: D, audience, stories: [], lives: [], revenue: null, days: DAYS, last, platforms, demo: false };
}
