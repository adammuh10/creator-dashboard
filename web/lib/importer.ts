// Membaca file ekspor (CSV / Excel) dari TikTok Studio, Meta Business Suite
// (Instagram & Facebook), dan YouTube Studio, lalu menyusunnya jadi dataset.
import type { Dataset, Metrik, Sumber } from "./dataset";
import type { Audience, Daily, Format, Platform, Post, Share } from "./types";
import { lokal } from "./lokal";

export type Kind = "posts" | "daily" | "followers" | "activity" | "viewers" | "age" | "gender" | "countries" | "cities" | "unknown";
export const KIND_LABEL: Record<Kind, string> = {
  posts: "data per postingan",
  daily: "data harian (overview)",
  followers: "riwayat followers",
  activity: "jam aktif followers",
  viewers: "penonton baru vs kembali",
  age: "umur audiens",
  gender: "gender audiens",
  countries: "negara audiens",
  cities: "kota audiens",
  unknown: "belum dikenali",
};

export interface ImpPost {
  k: string;
  tags?: string[];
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
  cover?: string;
  /** username akun asal (diisi saat sinkron akun terhubung) */
  akun?: string;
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
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  /** username akun asal angka followers (diisi saat sinkron akun terhubung) */
  akun?: string;
}
export interface AudPart {
  age?: Share[];
  gender?: Share[];
  countries?: Share[];
  cities?: Share[];
  active?: number[][]; // 7 hari x 24 jam, 0..1
  newViewers?: number;
  /** TikTok: audiens tab Penonton (yang menonton), terpisah dari tab Pengikut di atas */
  penonton?: Omit<AudPart, "penonton">;
}
/** Gabungkan potongan audiens; `penonton` digabung per bagian, tidak ditimpa utuh. */
export const gabungAud = (cur: AudPart | undefined, inc: AudPart): AudPart => ({
  ...cur,
  ...inc,
  ...(cur?.penonton || inc.penonton ? { penonton: { ...cur?.penonton, ...inc.penonton } } : {}),
});
export type ImpAud = Partial<Record<Platform, AudPart>>;

type Field =
  | "link" | "profileVisits" | "ctr" | "impressions" | "avgWatch" | "completion" | "watchHours" | "reach" | "views"
  | "likes" | "comments" | "shares" | "saves" | "unfollows" | "followers" | "newFollowers" | "interactions"
  | "duration" | "date" | "format" | "title";

const RULES: [RegExp, Field][] = [
  [/permalink|tautan|link|url|(post|video|content|konten) ?id$/i, "link"],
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
  // "Time" di ekspor TikTok = tanggal ekspor, bukan tanggal posting, kalau ada kolom waktu posting
  const hasPostTime = head.some((h) => /post|publish|diposting|dipublikasikan|created|dibuat/i.test(h) && /time|date|waktu|tanggal/i.test(h));
  return head.map((h) => {
    if (hasPostTime && /^(time|waktu|export (time|date)|tanggal ekspor)$/i.test(h.trim())) return null;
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

const BISA_DIBACA = /\.(csv|xlsx|xls)$/i;
export const isZip = (f: File) => /\.zip$/i.test(f.name) || /(^|\/)(x-)?zip(-compressed)?$/.test(f.type);

/** Buka .zip (mis. ekspor TikTok Studio yang dikompres) di browser dan ambil semua file .csv/.xlsx di dalamnya.
 *  Folder di dalam zip diabaikan; nama file dipakai apa adanya supaya jenisnya (Overview, Content, ...) tetap dikenali. */
export async function bukaZip(f: File): Promise<File[]> {
  const { unzip } = await import("fflate");
  const data = new Uint8Array(await f.arrayBuffer());
  let total = 0;
  const isi = await new Promise<Record<string, Uint8Array>>((ok, tolak) =>
    unzip(
      data,
      {
        filter: (e) => {
          const nama = e.name.split("/").pop() ?? "";
          if (e.name.startsWith("__MACOSX/") || nama.startsWith(".") || !BISA_DIBACA.test(nama)) return false;
          total += e.originalSize;
          return e.originalSize <= 30_000_000 && total <= 100_000_000;
        },
      },
      (err, hasil) => (err ? tolak(err) : ok(hasil)),
    ),
  );
  return Object.entries(isi).map(([jalur, isiFile]) => new File([isiFile as BlobPart], jalur.split("/").pop() ?? jalur));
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
/** Tahun untuk tanggal tanpa tahun: tahun ini, kecuali tanggalnya masih di depan (berarti tahun lalu). */
function inferYear(m: number, d: number, ref: Date) {
  const y = ref.getFullYear();
  return m > ref.getMonth() + 1 || (m === ref.getMonth() + 1 && d > ref.getDate()) ? y - 1 : y;
}
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function parseDate(v: string, ref: Date = new Date()): { date: string; hour: number; noYear: boolean } | null {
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
  } else if ((r = s.match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?(?:\s+(\d{4}))?/i))) [d, m, y] = [+r[1], BULAN[r[2].toLowerCase()] ?? 0, +(r[3] ?? 0)];
  else if ((r = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?/i))) [m, d, y] = [BULAN[r[1].toLowerCase()] ?? 0, +r[2], +(r[3] ?? 0)];
  if (!m || !d || m > 12 || d > 31) return null;
  const noYear = !y;
  if (noYear) y = inferYear(m, d, ref);
  return { date: iso(y, m, d), hour: Math.min(23, Math.max(0, hour)), noYear };
}

/** Tanggal berurutan tanpa tahun (riwayat harian): tahun dihitung mundur dari baris terakhir. */
function sequenceDates(values: string[], ref: Date = new Date()): (string | null)[] {
  const parsed = values.map((v) => parseDate(v, ref));
  const out: (string | null)[] = parsed.map((p) => p?.date ?? null);
  if (!parsed.some((p) => p?.noYear)) return out;
  let year: number | null = null;
  let prevMD: number | null = null;
  for (let i = parsed.length - 1; i >= 0; i--) {
    const p = parsed[i];
    if (!p) continue;
    const m = +p.date.slice(5, 7), d = +p.date.slice(8, 10);
    const md = m * 100 + d;
    if (year === null) year = inferYear(m, d, ref);
    else if (prevMD !== null && md > prevMD) year -= 1;
    prevMD = md;
    out[i] = iso(year, m, d);
  }
  return out;
}

/** Waktu unggah persis dari ID video TikTok (32 bit teratas = detik Unix). */
function tiktokTime(link?: string): { date: string; hour: number } | null {
  const id = link?.match(/\/video\/(\d{15,})/)?.[1];
  if (!id) return null;
  const t = new Date(Number(BigInt(id) >> BigInt(32)) * 1000);
  if (t.getFullYear() < 2016 || t.getFullYear() > 2100) return null;
  return { date: iso(t.getFullYear(), t.getMonth() + 1, t.getDate()), hour: t.getHours() };
}

/* ---------- Deteksi jenis file ---------- */
/* ---------- Deteksi otomatis: platform dan jenis file ---------- */
const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();

export function detectKind(head: string[], body: string[][]): Kind {
  const H = head.map(norm);
  const has = (re: RegExp) => H.some((h) => re.test(h));
  const map = mapColumns(head);
  if (has(/^hour$|^jam$/) && has(/active|aktif|online/)) return "activity";
  if (has(/new viewers|penonton baru/) && has(/returning|kembali/)) return "viewers";
  if (has(/^gender$|jenis kelamin/)) return "gender";
  if (has(/territor|countr|negara|wilayah/)) return "countries";
  if (has(/^cit|kota/)) return "cities";
  if (has(/^age$|usia|umur|age range|kelompok usia/)) return "age";
  if (map.includes("title") && (map.includes("views") || map.includes("likes") || map.includes("reach"))) return "posts";
  if (map.includes("date") && has(/^followers$|total followers|jumlah (pengikut|followers)/) && !map.includes("views")) return "followers";
  if (map.includes("date") && (map.includes("views") || map.includes("reach") || map.includes("profileVisits") || map.includes("newFollowers"))) return "daily";
  // tabel 2 kolom (label + angka) tanpa judul yang jelas: tebak dari isinya
  const labels = body.map((r) => (r[0] ?? "").toLowerCase());
  if (head.length <= 3 && labels.some((l) => /\d{2}\s*[-–]\s*\d{2}|\d{2}\+/.test(l))) return "age";
  if (head.length <= 3 && labels.some((l) => /^(female|male|perempuan|laki|wanita|pria)/.test(l))) return "gender";
  return "unknown";
}

export function detectPlatform(file: string, head: string[], body: string[][]): Platform | null {
  const sample = body.slice(0, 40).flat().join(" ").toLowerCase();
  if (/tiktok\.com/.test(sample)) return "tiktok";
  if (/instagram\.com/.test(sample)) return "instagram";
  if (/youtube\.com|youtu\.be/.test(sample)) return "youtube";
  if (/facebook\.com|fb\.com|fb\.watch/.test(sample)) return "facebook";
  const H = head.map(norm).join("|");
  const f = file.toLowerCase();
  if (/^(follower|content|overview|viewers|live)/.test(f.replace(/^.*[\\/]/, "")) || /video title|video link|total play time|watched full video/.test(H)) return "tiktok";
  if (/\big (reel|carousel|image|story)\b/.test(sample) || /instagram/.test(f)) return "instagram";
  if (/youtube/.test(f) || /watch time hours|impressions click through|video publish time|subscribers gained/.test(H)) return "youtube";
  if (/facebook|fb/.test(f) || /reactions|reaksi/.test(H)) return "facebook";
  return null;
}

/* ---------- Postingan ---------- */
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

/** Judul rapi dari caption: buang hashtag/mention, ambil kalimat pertama. */
export function cleanTitle(caption: string) {
  const tags = [...caption.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1].toLowerCase());
  let t = caption.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/@[\w.]+(\s+[A-Z][\w&]*)*/g, "").replace(/\s+/g, " ").trim();
  const first = t.split(/(?<=[.!?✨💥🙌🏻])\s/u)[0] ?? t;
  t = (first.length >= 12 ? first : t).trim();
  if (t.length > 160) t = `${t.slice(0, 157).replace(/\s+\S*$/, "")}…`;
  return { title: t, tags: tags.slice(0, 5) };
}

export function toPosts(platform: Platform, head: string[], body: string[][]): ImpPost[] {
  const map = mapColumns(head);
  const H = head.map(norm);
  const exportIdx = H.findIndex((h) => h === "time" || h === "export date");
  const col = (r: string[], f: Field) => {
    const i = map.indexOf(f);
    return i >= 0 ? r[i] : undefined;
  };
  const out: ImpPost[] = [];
  for (const r of body) {
    const caption = col(r, "title") ?? "";
    const link = col(r, "link");
    const ref = exportIdx >= 0 && exportIdx !== map.indexOf("date") ? (parseDate(r[exportIdx] ?? "") ? new Date(`${parseDate(r[exportIdx])!.date}T12:00:00`) : new Date()) : new Date();
    const dt = (platform === "tiktok" && tiktokTime(link)) || parseDate(col(r, "date") ?? "", ref);
    const views = num(col(r, "views")) ?? num(col(r, "reach")) ?? num(col(r, "impressions"));
    if (!dt || views === undefined) continue;
    const durationSec = num(col(r, "duration"));
    let completion = num(col(r, "completion"));
    if (completion !== undefined && completion > 1) completion /= 100;
    let ctr = num(col(r, "ctr"));
    if (ctr !== undefined && ctr > 1) ctr /= 100;
    const watchH = num(col(r, "watchHours"));
    const avgWatch = num(col(r, "avgWatch")) ?? (watchH && views ? (watchH * 3600) / views : undefined);
    const { title, tags } = cleanTitle(caption);
    out.push({
      k: `${platform}|${link || `${caption.slice(0, 60)}|${dt.date}`}`,
      tags,
      platform,
      title: title || (tags.length ? tags.map((t) => `#${t}`).join(" ") : `Postingan ${dt.date}`),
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

/* ---------- Harian ---------- */
export function toDaily(platform: Platform, head: string[], body: string[][]): ImpDaily[] {
  const map = mapColumns(head);
  const col = (r: string[], f: Field) => {
    const i = map.indexOf(f);
    return i >= 0 ? r[i] : undefined;
  };
  const dates = sequenceDates(body.map((r) => col(r, "date") ?? ""));
  const out: ImpDaily[] = [];
  body.forEach((r, i) => {
    const date = dates[i];
    if (!date) return;
    const likes = num(col(r, "likes")) ?? 0, comments = num(col(r, "comments")) ?? 0, shares = num(col(r, "shares")) ?? 0, saves = num(col(r, "saves")) ?? 0;
    out.push({
      platform,
      date,
      views: num(col(r, "views")) ?? 0,
      reach: num(col(r, "reach")),
      interactions: num(col(r, "interactions")) ?? (likes + comments + shares + saves || undefined),
      profileVisits: num(col(r, "profileVisits")),
      follows: num(col(r, "newFollowers")),
      unfollows: num(col(r, "unfollows")),
      followers: num(col(r, "followers")),
      likes: num(col(r, "likes")),
      comments: num(col(r, "comments")),
      shares: num(col(r, "shares")),
      saves: num(col(r, "saves")),
    });
  });
  return out;
}

/** Riwayat followers (TikTok FollowerHistory: Date, Followers, Difference). */
export function toFollowers(platform: Platform, head: string[], body: string[][]): ImpDaily[] {
  const H = head.map(norm);
  const di = H.findIndex((h) => /date|tanggal/.test(h));
  const fi = H.findIndex((h) => /^followers$|total followers|jumlah/.test(h));
  const ci = H.findIndex((h) => /difference|selisih|change|perubahan|net/.test(h));
  if (di < 0 || fi < 0) return [];
  const dates = sequenceDates(body.map((r) => r[di] ?? ""));
  const out: ImpDaily[] = [];
  body.forEach((r, i) => {
    if (!dates[i]) return;
    const diff = ci >= 0 ? num(r[ci]) ?? 0 : 0;
    out.push({ platform, date: dates[i]!, views: 0, followers: num(r[fi]), follows: Math.max(0, diff), unfollows: Math.max(0, -diff) });
  });
  return out;
}

/** Jam aktif followers (TikTok FollowerActivity: Date, Hour, Active followers) → grid 7 hari x 24 jam. */
export function toActivity(head: string[], body: string[][]): number[][] | null {
  const H = head.map(norm);
  const di = H.findIndex((h) => /date|tanggal|day|hari/.test(h));
  const hi = H.findIndex((h) => /^hour$|^jam$/.test(h));
  const vi = H.findIndex((h, i) => i !== di && i !== hi && /active|aktif|followers|online/.test(h));
  if (hi < 0 || vi < 0) return null;
  const dates = di >= 0 ? sequenceDates(body.map((r) => r[di] ?? "")) : body.map(() => null);
  const sum = Array.from({ length: 7 }, () => new Array(24).fill(0));
  const cnt = Array.from({ length: 7 }, () => new Array(24).fill(0));
  body.forEach((r, i) => {
    const h = num(r[hi]);
    const v = num(r[vi]);
    if (h === undefined || v === undefined || h < 0 || h > 23) return;
    const wd = dates[i] ? (new Date(`${dates[i]}T12:00:00`).getDay() + 6) % 7 : Math.floor(i / 24) % 7;
    sum[wd][h] += v;
    cnt[wd][h] += 1;
  });
  const avg = sum.map((row, d) => row.map((v, h) => (cnt[d][h] ? v / cnt[d][h] : 0)));
  const max = Math.max(...avg.flat());
  return max > 0 ? avg.map((row) => row.map((v) => v / max)) : null;
}

/** Penonton baru vs kembali (TikTok Viewers). */
export function toViewers(head: string[], body: string[][]): number | undefined {
  const H = head.map(norm);
  const ni = H.findIndex((h) => /new viewers|penonton baru/.test(h));
  const ri = H.findIndex((h) => /returning|kembali/.test(h));
  if (ni < 0 || ri < 0) return undefined;
  let n = 0, r = 0;
  for (const row of body) {
    n += num(row[ni]) ?? 0;
    r += num(row[ri]) ?? 0;
  }
  return n + r > 0 ? n / (n + r) : undefined;
}

const NEGARA: Record<string, string> = {
  ID: "Indonesia", MY: "Malaysia", SG: "Singapura", VN: "Vietnam", TW: "Taiwan", US: "Amerika Serikat", PH: "Filipina", TH: "Thailand",
  JP: "Jepang", KR: "Korea Selatan", SA: "Arab Saudi", AE: "Uni Emirat Arab", AU: "Australia", GB: "Inggris", HK: "Hong Kong", IN: "India",
  BN: "Brunei", TL: "Timor Leste", NL: "Belanda", DE: "Jerman", CN: "Tiongkok", CA: "Kanada", FR: "Prancis", QA: "Qatar", EG: "Mesir",
  TR: "Turki", PK: "Pakistan", BD: "Bangladesh", MM: "Myanmar", KH: "Kamboja", MO: "Makau", NZ: "Selandia Baru", OTHERS: "Lainnya",
};
const GENDER: [RegExp, string][] = [[/female|perempuan|wanita|^f$/i, "Perempuan"], [/male|laki|pria|^m$/i, "Laki-laki"]];
export function toShares(kind: Kind, head: string[], body: string[][]): Share[] {
  const numIdx = head.findIndex((_, i) => i > 0 && body.some((r) => num(r[i]) !== undefined));
  if (numIdx < 0) return [];
  const raw = body
    .map((r) => {
      let label = (r[0] ?? "").trim();
      if (kind === "gender") label = GENDER.find(([re]) => re.test(label))?.[1] ?? "Lainnya";
      if (kind === "age") label = label.replace(/\s*-\s*/, "–").replace(/\s*(tahun|years?)\s*/i, "");
      if (kind === "countries" || kind === "cities") label = NEGARA[label.toUpperCase()] ?? (/^others?$|^lainnya$/i.test(label) ? "Lainnya" : label);
      return { label, v: num(r[numIdx]) ?? 0 };
    })
    .filter((x) => x.label && x.v > 0);
  const merged = new Map<string, number>();
  for (const x of raw) merged.set(x.label, (merged.get(x.label) ?? 0) + x.v);
  const total = [...merged.values()].reduce((a, b) => a + b, 0) || 1;
  const arr = [...merged.entries()].map(([label, v]) => ({ label, pct: v / total }));
  return [...arr.filter((x) => x.label !== "Lainnya").sort((a, b) => b.pct - a.pct), ...arr.filter((x) => x.label === "Lainnya")];
}

/* ---------- Satu file → hasil siap simpan ---------- */
export interface Analisis {
  file: string;
  platform: Platform | null;
  kind: Kind;
  posts?: ImpPost[];
  daily?: ImpDaily[];
  aud?: AudPart;
  n: number;
  ringkas: string;
}

export function analyze(file: string, rows: string[][], fallback: Platform | null = null): Analisis {
  const { head, body } = splitTable(rows);
  const platform = detectPlatform(file, head, body) ?? fallback;
  const kind = head.length ? detectKind(head, body) : "unknown";
  const base = { file, platform, kind };
  const pl = platform ?? "tiktok";
  switch (kind) {
    case "posts": {
      const posts = toPosts(pl, head, body);
      return { ...base, posts, n: posts.length, ringkas: `${posts.length} postingan` };
    }
    case "daily": {
      const daily = toDaily(pl, head, body);
      return { ...base, daily, n: daily.length, ringkas: `data harian ${daily.length} hari` };
    }
    case "followers": {
      const daily = toFollowers(pl, head, body);
      const lastF = daily.at(-1)?.followers;
      return { ...base, daily, n: daily.length, ringkas: `riwayat followers ${daily.length} hari${lastF ? `, sekarang ${new Intl.NumberFormat(lokal()).format(lastF)}` : ""}` };
    }
    case "activity": {
      const active = toActivity(head, body);
      return { ...base, aud: active ? { active } : undefined, n: active ? body.length : 0, ringkas: "jam aktif followers per hari dan jam" };
    }
    case "viewers": {
      const nv = toViewers(head, body);
      return { ...base, aud: nv !== undefined ? (pl === "tiktok" ? { penonton: { newViewers: nv } } : { newViewers: nv }) : undefined, n: nv !== undefined ? body.length : 0, ringkas: "penonton baru vs kembali" };
    }
    case "age":
    case "gender":
    case "countries":
    case "cities": {
      const sh = toShares(kind, head, body);
      return { ...base, aud: sh.length ? { [kind]: sh } : undefined, n: sh.length, ringkas: `${KIND_LABEL[kind]}: ${sh.slice(0, 3).map((x) => `${x.label} ${Math.round(x.pct * 100)}%`).join(", ")}` };
    }
    default:
      return { ...base, n: 0, ringkas: "kolomnya belum dikenali" };
  }
}

/* ---------- Gabung ke penyimpanan ---------- */
export function mergePosts(prev: ImpPost[], add: ImpPost[]) {
  const m = new Map(prev.map((p) => [p.k, p]));
  for (const p of add) {
    const old = m.get(p.k);
    if (!old) { m.set(p.k, p); continue; }
    // A newer source can lack fields an earlier one had (API sync has no saves or
    // watch time; a file export may). Keep the old value instead of blanking it.
    const merged: ImpPost = { ...old };
    for (const [f, v] of Object.entries(p) as [keyof ImpPost, unknown][]) {
      if (v === undefined || v === "" || (v === 0 && typeof old[f] === "number" && (old[f] as number) > 0)) continue;
      (merged as unknown as Record<string, unknown>)[f] = v;
    }
    m.set(p.k, merged);
  }
  return [...m.values()];
}
export function mergeDaily(prev: ImpDaily[], add: ImpDaily[]) {
  const m = new Map(prev.map((d) => [`${d.platform}|${d.date}`, d]));
  for (const d of add) {
    const old = m.get(`${d.platform}|${d.date}`);
    const clean = Object.fromEntries(Object.entries(d).filter(([k, v]) => v !== undefined && !(k === "views" && v === 0 && old?.views)));
    const baru = { ...old, ...clean } as Record<string, unknown>;
    // null = angka lama untuk hari itu ternyata belum final: dihapus, bukan ditulis 0
    for (const [k, v] of Object.entries(baru)) if (v === null) delete baru[k];
    m.set(`${d.platform}|${d.date}`, baru as unknown as ImpDaily);
  }
  return [...m.values()];
}

/* ---------- Susun dataset dari data impor ---------- */
const utc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));

export function buildDataset(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud): Dataset {
  const dates = [...posts.map((p) => p.date), ...daily.map((d) => d.date)];
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const last = dates.length ? Math.min(today, Math.max(...dates.map(utc))) : today;
  // Jendela data: minimal 1 tahun, diperpanjang sampai postingan terlama (maks. 3 tahun) supaya tidak ada yang hilang
  const first = dates.length ? Math.min(...dates.map(utc)) : last;
  const DAYS = Math.min(1095, Math.max(365, Math.round((last - first) / 86400000) + 1));
  const dayOf = (d: string) => DAYS - 1 - Math.round((last - utc(d)) / 86400000);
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
      topic: p.tags?.[0] ? `#${p.tags[0]}` : "Tanpa hashtag",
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
      cover: p.cover,
      link: /^https?:\/\//.test(p.k.split("|")[1] ?? "") ? p.k.split("|")[1] : undefined,
    }))
    .sort((a, b) => a.day - b.day || a.hour - b.hour);

  // Tiap metrik per platform punya SATU sumber supaya angka tidak tercampur:
  // - "harian" kalau ada angka per hari (file Overview, data akun). Hari tanpa angka = tidak ada data, bukan diisi dari postingan.
  // - "postingan" kalau sama sekali tidak ada angka harian: dijumlah dari postingan menurut tanggal unggah.
  const D: Daily[] = [];
  const derived: Platform[] = [];
  const sumber: NonNullable<Dataset["sumber"]> = {};
  const rawReach = new Map(posts.map((p) => [p.k, p.reach ?? 0]));
  for (const pl of platforms) {
    const own = [...daily.filter((d) => d.platform === pl).map((d) => [dayOf(d.date), d] as const)].filter(([d]) => d >= 0 && d < DAYS).sort((a, b) => a[0] - b[0]);
    const ownMap = new Map(own);
    const ps = P.filter((p) => p.platform === pl);
    const byDay = new Map<number, Post[]>();
    for (const p of ps) byDay.set(p.day, [...(byDay.get(p.day) ?? []), p]);
    const hari: Record<Metrik, Set<number>> = { views: new Set(), reach: new Set(), interactions: new Set(), profileVisits: new Set(), follows: new Set(), net: new Set() };
    // follow/unfollow dari selisih total followers, hanya antar dua hari berurutan (selisih beberapa hari tidak bisa dipecah per hari)
    const snap = new Map<number, number>();
    let lastF: { day: number; f: number } | null = null;
    // kalau tidak pernah ada hari dengan follow DAN unfollow sekaligus, angkanya selisih bersih (mis. FollowerHistory TikTok)
    let kotor = false;
    // angka follow per hari yang dikirim langsung (mis. sinkron Instagram) lebih tepat daripada selisih total followers:
    // total followers dari sinkron diambil pada jam sinkron, bukan akhir hari, jadi selisihnya tidak dipakai
    const adaFollow = own.some(([, o]) => o.follows !== undefined);
    for (const [day, o] of own) {
      if ((o.follows ?? 0) > 0 && (o.unfollows ?? 0) > 0) kotor = true;
      // baris dari sinkron akun berisi views 0 sebagai pengisi: bukan angka views.
      // Baris file ekspor harian (Overview TikTok) punya kolom tampilan profil / suka / komentar / bagikan: views 0 di situ
      // angka asli dari aplikasinya. (File yang diimpor sebelum 11 Des belum menyimpan suka, tapi tampilan profil sudah.)
      const ekspor = o.profileVisits !== undefined || o.likes !== undefined || o.comments !== undefined || o.shares !== undefined;
      if (o.views > 0 || o.interactions !== undefined || ekspor) hari.views.add(day);
      if (o.reach !== undefined) hari.reach.add(day);
      if (o.interactions !== undefined || ekspor) hari.interactions.add(day);
      if (o.profileVisits !== undefined) hari.profileVisits.add(day);
      if (o.follows !== undefined) hari.follows.add(day);
      if (o.follows !== undefined && o.unfollows !== undefined) hari.net.add(day);
      if (o.followers && !adaFollow) {
        if (lastF && lastF.day === day - 1 && o.follows === undefined && o.unfollows === undefined) {
          snap.set(day, o.followers - lastF.f);
          hari.net.add(day);
          hari.follows.add(day);
        }
        lastF = { day, f: o.followers };
      }
    }
    const pilih = (m: Metrik, adaDiPost: boolean): Sumber | undefined => (hari[m].size ? { jenis: "harian", hari: hari[m] } : adaDiPost ? { jenis: "postingan" } : undefined);
    const src: Partial<Record<Metrik, Sumber>> = {
      views: pilih("views", ps.length > 0),
      reach: pilih("reach", ps.some((p) => (rawReach.get(p.id) ?? 0) > 0)),
      interactions: pilih("interactions", ps.length > 0),
      profileVisits: pilih("profileVisits", ps.some((p) => p.profileVisits > 0)),
      follows: pilih("follows", ps.some((p) => p.newFollowers > 0)),
      net: hari.net.size ? { jenis: "harian", hari: hari.net, bersih: !kotor } : undefined,
    };
    sumber[pl] = src;
    if (src.views?.jenis === "postingan") derived.push(pl);
    const nilai = (m: Metrik, day: number, dariBaris: number | undefined, dariPost: () => number) => {
      const s = src[m];
      if (!s) return 0;
      if (s.jenis === "harian") return s.hari.has(day) ? (dariBaris ?? 0) : 0;
      return dariPost();
    };
    let followers = 0;
    for (let day = 0; day < DAYS; day++) {
      const o = ownMap.get(day);
      const pd = byDay.get(day) ?? [];
      if (o?.followers) followers = o.followers;
      const sn = snap.get(day);
      D.push({
        day,
        platform: pl,
        views: nilai("views", day, o?.views, () => pd.reduce((a, p) => a + p.views, 0)),
        reach: nilai("reach", day, o?.reach, () => pd.reduce((a, p) => a + (rawReach.get(p.id) ?? 0), 0)),
        profileVisits: nilai("profileVisits", day, o?.profileVisits, () => pd.reduce((a, p) => a + p.profileVisits, 0)),
        linkTaps: 0,
        follows: sn !== undefined ? Math.max(0, sn) : nilai("follows", day, o?.follows, () => pd.reduce((a, p) => a + p.newFollowers, 0)),
        unfollows: sn !== undefined ? Math.max(0, -sn) : src.net?.jenis === "harian" && src.net.hari.has(day) ? (o?.unfollows ?? 0) : 0,
        followers,
        interactions: nilai("interactions", day, o?.interactions, () => pd.reduce((a, p) => a + p.likes + p.comments + p.shares + (p.platform === "tiktok" ? 0 : p.saves), 0)),
        ...(o?.likes !== undefined ? { likes: o.likes } : {}),
        ...(o?.comments !== undefined ? { comments: o.comments } : {}),
        ...(o?.shares !== undefined ? { shares: o.shares } : {}),
        ...(o?.saves !== undefined ? { saves: o.saves } : {}),
      });
    }
  }

  const audience: Dataset["audience"] = {};
  for (const pl of platforms) {
    const a = aud[pl];
    if (!a) continue;
    const lastF = D.filter((d) => d.platform === pl && d.followers > 0).at(-1)?.followers ?? 0;
    audience[pl] = {
      platform: pl,
      followers: lastF,
      gender: a.gender ?? [],
      age: a.age ?? [],
      countries: a.countries ?? [],
      cities: a.cities ?? [],
      active: a.active ?? Array.from({ length: 7 }, () => new Array(24).fill(0)),
      newViewers: a.newViewers,
      penonton: a.penonton
        ? {
            platform: pl,
            followers: lastF,
            gender: a.penonton.gender ?? [],
            age: a.penonton.age ?? [],
            countries: a.penonton.countries ?? [],
            cities: a.penonton.cities ?? [],
            active: a.penonton.active ?? Array.from({ length: 7 }, () => new Array(24).fill(0)),
            newViewers: a.penonton.newViewers,
          }
        : undefined,
    };
  }

  // Metrik yang tidak ada di file mana pun: tampil "–", bukan 0
  const missing: Dataset["missing"] = [];
  const tiada = (m: Metrik) => platforms.every((p) => !sumber[p]?.[m]);
  if (tiada("reach")) missing.push("reach");
  if (tiada("profileVisits")) missing.push("profileVisits");
  if (!posts.some((p) => p.saves > 0)) missing.push("saves");
  if (tiada("follows") && tiada("net")) missing.push("follows");
  return { posts: P, daily: D, audience, stories: [], lives: [], revenue: null, days: DAYS, last, platforms, demo: false, derived, missing, sumber };
}
