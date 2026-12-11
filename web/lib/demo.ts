// Data contoh yang deterministik (hasil sama di server dan browser).
// Nanti diganti data impor pengguna dari database.
import type {
  Audience,
  Daily,
  Format,
  Live,
  Platform,
  Post,
  Story,
  YtRevenue,
} from "./types";
import { TODAY } from "./hari";
import type { AkunKey, Periode } from "./periode";

export const DAYS = 90;
// Kemarin = hari terakhir data (indeks DAYS - 1); data contoh ikut bergeser setiap hari.
export const LAST_DATE_UTC = Date.UTC(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1, +TODAY.slice(8, 10) - 1);
/** Indeks hari untuk n hari sebelum hari ini (1 = kemarin). */
const hariLalu = (n: number) => DAYS - n;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r = rng(20261126);
const between = (a: number, b: number) => a + (b - a) * r();
const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
const round = Math.round;

/** 0 = Senin ... 6 = Minggu */
export function weekday(day: number) {
  const d = new Date(LAST_DATE_UTC - (DAYS - 1 - day) * 86400000);
  return (d.getUTCDay() + 6) % 7;
}
export function dateOf(day: number) {
  return new Date(LAST_DATE_UTC - (DAYS - 1 - day) * 86400000);
}

// Niche contoh: creator economy & brand content (tips kreator, rate card, kerja sama brand).
const TOPICS: Record<string, { f: number; titles: string[] }> = {
  "Rate card & nego": { f: 1.9, titles: ["Cara bikin rate card part 1", "Nego fee sama brand tanpa canggung", "Berapa harga 1 video TikTok?", "Rate card 10 ribu followers", "Brand minta diskon, jawab gini", "Cara bikin rate card part 2", "Fee endorse pertamaku ternyata kemurahan", "Paket bundling biar brand mau", "Hitung fee dari engagement, bukan followers", "Kontrak endorse: 5 hal wajib dicek", "Cara bikin rate card part 3", "Usage rights itu bayar lagi?"] },
  "Tips pemula": { f: 1.6, titles: ["3 kesalahan kreator pemula", "Mulai ngonten dari 0 followers", "Hook 3 detik biar ga di-skip", "Konsisten posting tanpa burnout", "Cari niche dalam 1 minggu", "Kenapa views-mu mentok di 200", "Bio yang bikin orang follow", "Jadwal posting yang realistis", "Caption yang bikin orang komen", "Konten pertama: rekam aja dulu"] },
  "Brand deal BTS": { f: 1.1, titles: ["Behind the scene konten brand", "Isi brief brand pertamaku", "Cara pitching ke brand lewat email", "Revisi dari brand, harus gimana?", "Brand telat bayar, ini caraku nagih", "Sehari syuting 3 brand", "Ditolak brand 10 kali, lalu?", "Proses endorse dari DM sampai invoice", "Bikin media kit dalam 30 menit"] },
  "Gear & setup": { f: 0.8, titles: ["Setup ngonten di kamar kos", "Lighting murah di bawah 200 ribu", "Mic murah vs mahal", "HP lama masih bisa buat ngonten", "Tripod 50 ribu vs 300 ribu", "Background estetik modal 100 ribu", "Isi tas ngonten di luar rumah"] },
  "Tips editing": { f: 0.75, titles: ["Template edit buat video review", "Edit video 10 menit selesai", "Subtitle otomatis yang rapi", "Transisi simpel yang bikin betah", "Color grading di HP", "Sound effect biar ga flat", "Potong jeda biar tempo cepat"] },
  "Day in my life": { f: 0.65, titles: ["Day in my life full-time kreator", "Sehari bikin 4 konten", "Ngonten sambil kerja di kafe", "Senin produktif seorang kreator", "Weekend tetap ngonten?", "Batch shooting hari Minggu", "Sehari tanpa HP, bisa?"] },
};
const TOPIC_KEYS = Object.keys(TOPICS);
const HOURS = [7, 9, 12, 16, 19, 20, 21];

function slotFactor(day: number, hour: number) {
  const wd = weekday(day);
  let f = 1;
  if (hour >= 19 && hour <= 21) f *= 1.35;
  if (hour <= 9) f *= 0.72;
  if (wd === 4 || wd === 5) f *= 1.3; // Jum, Sab
  if (wd === 1 && hour <= 12) f *= 0.6; // Sel pagi
  return f;
}

function sources(p: Platform): { label: string; pct: number }[] {
  const raw: [string, number][] =
    p === "tiktok"
      ? [["For You", between(62, 78)], ["Profil", between(6, 12)], ["Following", between(4, 9)], ["Pencarian", between(5, 14)], ["Suara", between(1, 4)]]
      : p === "instagram"
        ? [["Tab Reels", between(40, 58)], ["Beranda", between(18, 30)], ["Explore", between(8, 18)], ["Profil", between(4, 9)], ["Hashtag", between(1, 4)]]
        : [["Feed Shorts", between(40, 60)], ["Pencarian YouTube", between(10, 20)], ["Video yang disarankan", between(8, 18)], ["Fitur jelajah", between(5, 12)], ["Eksternal", between(1, 5)]];
  const sum = raw.reduce((a, b) => a + b[1], 0);
  return raw.map(([label, v]) => ({ label, pct: v / sum }));
}

function retention(completion: number, hook: number): number[] {
  // turun tajam di 10% awal (hook), lalu meluruh sampai titik "selesai"
  const pts: number[] = [];
  const afterHook = 1 - hook;
  const k = -Math.log(Math.max(completion, 0.05) / afterHook);
  for (let i = 0; i <= 20; i++) {
    const x = i / 20;
    const v = x <= 0.1 ? 1 - (hook * x) / 0.1 : afterHook * Math.exp((-k * (x - 0.1)) / 0.9);
    pts.push(Math.max(0, Math.min(1, v)));
  }
  return pts;
}

function makePosts(): Post[] {
  const posts: Post[] = [];
  const used = new Map<string, number>();
  const plan: { p: Platform; n: number; base: number }[] = [
    { p: "tiktok", n: 34, base: 9500 },
    { p: "instagram", n: 28, base: 5200 },
  ];
  for (const { p, n, base } of plan) {
    for (let i = 0; i < n; i++) {
      const day = Math.min(DAYS - 1, Math.floor((i + between(0.1, 0.9)) * (DAYS / n)));
      const topic = pick(TOPIC_KEYS);
      const t = TOPICS[topic];
      const hour = pick(HOURS);
      let format: Format = "Video";
      let durationSec: number | undefined;
      if (p === "tiktok") durationSec = round(pick([between(14, 45), between(20, 58), between(61, 110)]));
      if (p === "instagram") {
        format = pick<Format>(["Reels", "Reels", "Reels", "Carousel", "Carousel", "Foto"]);
        if (format === "Reels") durationSec = round(pick([between(12, 45), between(20, 58), between(62, 95)]));
      }
      if (p === "youtube") {
        format = i % 4 === 3 ? "Video panjang" : "Shorts";
        durationSec = format === "Shorts" ? round(between(18, 58)) : round(between(420, 900));
      }
      const hook = between(0.18, 0.5);
      const long = durationSec !== undefined && durationSec > 60 && format !== "Video panjang";
      const durF = long ? 0.45 : 1;
      const hookF = 1.35 - hook;
      const noise = Math.exp(between(-0.35, 0.35));
      const fmtF = format === "Carousel" ? 0.55 : format === "Foto" ? 0.35 : format === "Video panjang" ? 0.7 : 1;
      const views = round(base * t.f * slotFactor(day, hour) * durF * hookF * noise * fmtF);
      const isVideo = durationSec !== undefined;
      const completion = isVideo
        ? Math.max(0.06, Math.min(0.72, (format === "Video panjang" ? 0.28 : 0.62) - (durationSec! / (format === "Video panjang" ? 4000 : 220)) + (0.3 - hook) * 0.5))
        : undefined;
      const saveRate = format === "Carousel" ? between(0.03, 0.055) : between(0.006, 0.02) * (topic === "Rate card & nego" || topic === "Tips pemula" ? 1.6 : 1);
      pick(t.titles); // urutan angka acak tetap sama dengan versi sebelumnya
      const seen = (used.get(`${p}${topic}`) ?? 0) + 1;
      used.set(`${p}${topic}`, seen);
      // judul berurutan per topik (tidak ada judul kembar dengan nomor di belakangnya)
      const titleBase = t.titles[(seen - 1 + (p === "instagram" ? 3 : 0)) % t.titles.length];
      const post: Post = {
        id: `${p}-${i}`,
        platform: p,
        title: format === "Carousel" ? `${titleBase} (carousel)` : titleBase,
        topic,
        format,
        day,
        hour,
        durationSec,
        views,
        reach: round(views * between(0.7, 0.86)),
        likes: round(views * between(0.05, 0.09) * Math.sqrt(t.f)),
        comments: round(views * between(0.003, 0.009)),
        shares: round(views * between(0.003, 0.013) * t.f),
        saves: round(views * saveRate),
        profileVisits: round(views * between(0.01, 0.022)),
        newFollowers: round(views * between(0.003, 0.009) * (t.f > 1.2 ? 1.4 : 1)),
        followersShare: between(0.22, 0.5),
        completion,
        avgWatchSec: isVideo ? Math.round(durationSec! * (completion! * 0.55 + 0.22)) : undefined,
        retention: isVideo ? retention(completion!, hook) : undefined,
        sources: sources(p),
      };
      if (p === "youtube") {
        post.ctr = between(0.028, 0.092);
        post.impressions = round(views / post.ctr);
      }
      posts.push(post);
    }
  }
  tandaiSponsor(posts);
  return posts.sort((a, b) => a.day - b.day || a.hour - b.hour);
}

/** Postingan berbayar di data contoh, cocok dengan kerja sama di menu Endorsement (nama brand ada di judul).
 *  Angka pertama = berapa hari sebelum hari ini. */
const SPONSOR: [number, Platform, string, string, number][] = [
  [6, "tiktok", "Ring light Ringlite buat ngonten di kamar", "Gear & setup", 1.7],
  [14, "tiktok", "Kopi Kerja nemenin editing malam", "Day in my life", 1.25],
  [23, "instagram", "Catat cuan endorse pakai Dompet Kita", "Rate card & nego", 2.1],
  [20, "instagram", "Dompet Kita: 2 minggu catat pemasukan", "Rate card & nego", 1.5],
  [39, "tiktok", "Mic Jernih: tes suara di luar ruangan", "Gear & setup", 1.35],
  [36, "tiktok", "Mic Jernih part 2: tes di kafe", "Gear & setup", 1.1],
  [65, "instagram", "Kreasi Studio, template edit gratis", "Tips editing", 2.4],
  [79, "tiktok", "Kelas Konten: worth it buat pemula?", "Tips pemula", 1.6],
];
function tandaiSponsor(posts: Post[]) {
  const dipakai = new Set<string>();
  for (const [lalu, pf, title, topic, k] of SPONSOR) {
    const day = hariLalu(lalu);
    const pool = posts.filter((p) => p.platform === pf && (pf !== "instagram" || p.format === "Reels"));
    const sorted = pool.map((p) => p.views).sort((a, b) => a - b);
    const med = sorted[Math.floor(sorted.length / 2)] ?? 1;
    const c = pool.filter((p) => !dipakai.has(p.id)).sort((a, b) => Math.abs(a.day - day) - Math.abs(b.day - day))[0];
    if (!c) continue;
    dipakai.add(c.id);
    const f = (med * k) / Math.max(1, c.views);
    for (const key of ["views", "reach", "likes", "comments", "shares", "saves", "profileVisits", "newFollowers"] as const) c[key] = Math.round(c[key] * f);
    c.title = title;
    c.topic = topic;
    c.day = day;
  }
}

const START_FOLLOWERS: Record<string, number> = { tiktok: 29400, instagram: 16900 };
const BASELINE: Record<string, number> = { tiktok: 1400, instagram: 900 };

/** repost & balasan story per hari (Instagram), dipakai angka screenshot contoh */
const EKSTRA: Record<string, { reposts: number[]; replies: number[] }> = {};

function makeDaily(posts: Post[]): Daily[] {
  const out: Daily[] = [];
  const decay = [0.46, 0.24, 0.12, 0.07, 0.04, 0.03, 0.02, 0.02];
  for (const p of ["tiktok", "instagram"] as Platform[]) {
    const z = () => new Array(DAYS).fill(0);
    const views = z(), follows = z(), visits = z(), likes = z(), comments = z(), shares = z(), saves = z();
    for (const post of posts.filter((x) => x.platform === p)) {
      decay.forEach((d, k) => {
        const day = post.day + k;
        if (day < DAYS) {
          views[day] += post.views * d;
          follows[day] += post.newFollowers * d;
          visits[day] += post.profileVisits * d;
          likes[day] += post.likes * d;
          comments[day] += post.comments * d;
          shares[day] += post.shares * d;
          saves[day] += post.saves * d;
        }
      });
    }
    EKSTRA[p] = { reposts: z(), replies: z() };
    let followers = START_FOLLOWERS[p];
    for (let day = 0; day < DAYS; day++) {
      const growth = 1 + day / 260; // tren naik pelan
      const v = round((views[day] + BASELINE[p] * between(0.8, 1.2)) * growth);
      const f = round(follows[day] * growth + between(4, 18));
      const u = round(f * between(0.12, 0.3));
      followers += f - u;
      const l = round(likes[day] * growth + v * 0.004);
      const c = round(comments[day] * growth + v * 0.00047);
      const sh = round(shares[day] * growth + v * 0.0006);
      const sv = round(saves[day] * growth + v * 0.0005);
      const rep = p === "instagram" ? round((l + c) * between(0.01, 0.025)) : 0;
      const rpl = p === "instagram" ? round(v * between(0.0008, 0.002)) : 0;
      EKSTRA[p].reposts[day] = rep;
      EKSTRA[p].replies[day] = rpl;
      out.push({
        day,
        platform: p,
        views: v,
        reach: round(v * between(0.72, 0.82)),
        profileVisits: round(visits[day] + v * 0.004),
        linkTaps: round(v * between(0.0012, 0.003)),
        follows: f,
        unfollows: u,
        followers,
        // TikTok tidak punya angka "interaksi" & simpan di Ikhtisar: interaksinya suka + komentar + bagikan
        interactions: p === "instagram" ? l + c + sh + sv + rep + rpl : l + c + sh,
        likes: l,
        comments: c,
        shares: sh,
        ...(p === "instagram" ? { saves: sv } : {}),
      });
    }
  }
  return out;
}

function makeStories(): Story[] {
  const titles = [
    "Polling: fee video pertamamu?", "Behind the scene syuting brand", "Q&A rate card", "Link template di bio", "Repost Reels baru", "Lagi ngedit apa hari ini?",
    "Kuis: berapa fee 1 Reels?", "Unboxing paket dari brand", "Setup meja kerja pagi ini", "Tanya aku soal kontrak endorse", "Countdown video baru", "Hasil voting topik minggu ini",
    "Draft caption, pilih A atau B?", "Ngopi sambil balas DM brand", "Sneak peek Reels besok", "Cerita ditolak brand", "Template media kit gratis", "Rekap angka minggu ini",
    "Q&A: mulai dari 0 followers", "Lagi syuting di kafe", "Polling: jam posting favoritmu", "Link webinar kreator", "Testimoni brand terakhir", "Terima kasih 30 ribu followers",
  ];
  const out: Story[] = [];
  for (let i = 0; i < 24; i++) {
    const views = round(between(900, 1700));
    out.push({
      id: `st-${i}`,
      day: DAYS - 30 + Math.floor(i * 1.25),
      title: titles[i % titles.length],
      views,
      reach: round(views * between(0.88, 0.97)),
      forward: round(views * between(0.35, 0.6)),
      back: round(views * between(0.01, 0.04)),
      exits: round(views * between(0.05, 0.14)),
      nextStory: round(views * between(0.02, 0.07)),
      replies: round(views * between(0.002, 0.02)),
      linkClicks: i % 4 === 3 ? round(views * between(0.02, 0.06)) : 0,
      stickerTaps: i % 3 === 0 ? round(views * between(0.04, 0.12)) : 0,
    });
  }
  return out;
}

function makeLives(): Live[] {
  return [
    { id: "lv-1", day: DAYS - 62, title: "Live: tanya jawab rate card", durationMin: 48, views: 3120, uniqueViewers: 1840, peak: 212, avgWatchMin: 3.1, newFollowers: 96, comments: 640, gifters: 23, diamonds: 1480 },
    { id: "lv-2", day: DAYS - 33, title: "Live: bedah brief brand", durationMin: 62, views: 4280, uniqueViewers: 2510, peak: 305, avgWatchMin: 3.8, newFollowers: 141, comments: 910, gifters: 37, diamonds: 2650 },
    { id: "lv-3", day: DAYS - 6, title: "Live: ngedit bareng", durationMin: 55, views: 5030, uniqueViewers: 2970, peak: 364, avgWatchMin: 4.2, newFollowers: 188, comments: 1120, gifters: 41, diamonds: 3020 },
  ];
}

function activeGrid(peakHours: number[], weekendBoost: number) {
  const g: number[][] = [];
  for (let d = 0; d < 7; d++) {
    const row: number[] = [];
    for (let h = 0; h < 24; h++) {
      let v = 0.05;
      if (h >= 6 && h <= 23) v = 0.25;
      for (const p of peakHours) v += Math.max(0, 0.6 - Math.abs(h - p) * 0.18);
      if (h >= 0 && h <= 4) v = 0.04 + (h === 0 ? 0.12 : 0);
      if (d >= 4) v *= weekendBoost;
      row.push(Math.min(1, v * between(0.92, 1.05)));
    }
    g.push(row);
  }
  const max = Math.max(...g.flat());
  return g.map((row) => row.map((v) => v / max));
}

const share = (pairs: [string, number][]) => {
  const sum = pairs.reduce((a, b) => a + b[1], 0);
  return pairs.map(([label, v]) => ({ label, pct: v / sum }));
};

function makeAudience(daily: Daily[]): Partial<Record<Platform, Audience>> {
  const last = (p: Platform) => daily.filter((d) => d.platform === p).at(-1)!.followers;
  return {
    tiktok: {
      platform: "tiktok",
      followers: last("tiktok"),
      gender: share([["Perempuan", 66], ["Laki-laki", 33], ["Lainnya", 1]]),
      age: share([["18–24", 46], ["25–34", 31], ["35–44", 13], ["45–54", 6], ["55+", 4]]),
      countries: share([["Indonesia", 92], ["Malaysia", 4], ["Singapura", 1.5], ["Lainnya", 2.5]]),
      cities: share([["Jakarta", 21], ["Surabaya", 9], ["Bandung", 8], ["Bekasi", 6], ["Medan", 5], ["Lainnya", 51]]),
      active: activeGrid([12, 20, 22], 1.12),
      newViewers: 0.71,
      interests: ["Konten kreator", "Bisnis online", "Fotografi", "Teknologi", "Karier"],
      // tab Penonton: orang yang menonton (bukan hanya pengikut), lebih muda dan lebih menyebar
      penonton: {
        platform: "tiktok",
        followers: last("tiktok"),
        gender: share([["Perempuan", 58], ["Laki-laki", 41], ["Lainnya", 1]]),
        age: share([["18–24", 52], ["25–34", 27], ["35–44", 11], ["45–54", 6], ["55+", 4]]),
        countries: share([["Indonesia", 88], ["Malaysia", 6], ["Singapura", 2], ["Lainnya", 4]]),
        cities: share([["Jakarta", 17], ["Surabaya", 8], ["Bandung", 7], ["Medan", 6], ["Makassar", 4], ["Lainnya", 58]]),
        active: activeGrid([13, 19, 22], 1.18),
        newViewers: 0.74,
      },
    },
    instagram: {
      platform: "instagram",
      followers: last("instagram"),
      gender: share([["Perempuan", 72], ["Laki-laki", 28]]),
      age: share([["13–17", 3], ["18–24", 41], ["25–34", 38], ["35–44", 12], ["45–54", 4], ["55+", 2]]),
      countries: share([["Indonesia", 95], ["Malaysia", 2], ["Lainnya", 3]]),
      cities: share([["Jakarta", 24], ["Bandung", 9], ["Surabaya", 8], ["Tangerang", 6], ["Depok", 5], ["Lainnya", 48]]),
      active: activeGrid([8, 13, 20], 1.05),
      newViewers: 0.58,
    },
  };
}

export const POSTS: Post[] = makePosts();
export const DAILY: Daily[] = makeDaily(POSTS);
export const STORIES: Story[] = makeStories();
export const LIVES: Live[] = makeLives();
export const AUDIENCE: Partial<Record<Platform, Audience>> = makeAudience(DAILY);
export const YT_REVENUE: YtRevenue | null = null;

/**
 * Angka total akun seperti hasil screenshot TikTok Studio / Instagram Insight, supaya akun demo
 * terisi penuh. Rentang ≤ 90 hari dihitung dari data harian contoh (angkanya sama persis);
 * rentang lebih panjang diperkirakan dari 90 hari terakhir.
 */
function makePeriode(daily: Daily[]): Periode[] {
  const iso = (day: number) => new Date(LAST_DATE_UTC - (DAYS - 1 - day) * 864e5).toISOString().slice(0, 10);
  const savedAt = iso(DAYS - 1);
  const out: Periode[] = [];
  const sum = (p: Platform, s: number, e: number, f: (d: Daily) => number) => daily.filter((d) => d.platform === p && d.day >= s && d.day <= e).reduce((a, d) => a + f(d), 0);
  const ek = (p: Platform, k: "reposts" | "replies", s: number, e: number) => EKSTRA[p][k].slice(Math.max(0, s), e + 1).reduce((a, b) => a + b, 0);
  const pecah = (total: number, porsi: [string, number][]) => {
    const o: Record<string, number> = {};
    let sisa = total;
    porsi.forEach(([l, x], i) => {
      const v = i === porsi.length - 1 ? sisa : round(total * x);
      o[l] = v;
      sisa -= v;
    });
    return o;
  };
  const buat = (p: Platform, n: number, mundur = 0) => {
    const e = DAYS - 1 - mundur;
    const s = e - n + 1;
    // lebih dari 90 hari: perkirakan dari 90 hari terakhir (bulan-bulan awal sedikit lebih kecil)
    const k = s < 0 ? (n / (e + 1)) * (n <= 180 ? 0.88 : 0.76) : 1;
    const s0 = Math.max(0, s);
    const g = (f: (d: Daily) => number) => round(sum(p, s0, e, f) * k);
    const fEnd = daily.find((d) => d.platform === p && d.day === e)!.followers;
    const views = g((d) => d.views);
    const likes = g((d) => d.likes ?? 0), comments = g((d) => d.comments ?? 0), shares = g((d) => d.shares ?? 0);
    const net = g((d) => d.follows - d.unfollows);
    const akun: Partial<Record<AkunKey, number>> = { followers: fEnd, netFollowers: net, views, profileVisits: g((d) => d.profileVisits), likes, comments, shares };
    const base: Omit<Periode, "akun"> = { id: `${p}|demo|${n}|${mundur}`, platform: p, start: iso(s), end: iso(e), days: n, savedAt };
    if (p === "tiktok") {
      const rasio = n <= 7 ? 0.42 : n <= 28 ? 0.36 : n <= 60 ? 0.33 : 0.27;
      akun.viewers = round(views * rasio);
      akun.newViewers = round(akun.viewers * (n <= 7 ? 0.74 : n <= 28 ? 0.71 : n <= 60 ? 0.69 : 0.66));
      const cari = n <= 7 ? 0.11 : n <= 28 ? 0.09 : 0.08;
      return out.push({
        ...base,
        akun,
        trafik: [
          { label: "Untuk Anda", pct: 0.7 - cari + 0.09 },
          { label: "Profil pribadi", pct: 0.1 },
          { label: "Cari", pct: cari },
          { label: "Mengikuti", pct: 0.06 },
          { label: "Suara", pct: 0.03 },
          { label: "Lainnya", pct: 0.02 },
        ],
        kueri: [
          { label: "rate card tiktok", pct: n <= 7 ? 0.19 : 0.16 },
          { label: "cara jadi content creator", pct: 0.13 },
          { label: "nayla kreator", pct: n <= 7 ? 0.1 : 0.12 },
          { label: "cara nego endorse", pct: 0.09 },
          { label: "template rate card", pct: 0.07 },
          { label: "brief endorse", pct: 0.05 },
        ],
      });
    }
    const saves = g((d) => d.saves ?? 0);
    const reposts = round(ek(p, "reposts", s0, e) * k), replies = round(ek(p, "replies", s0, e) * k);
    const follows = g((d) => d.follows), unfollows = follows - net;
    const fv = n <= 7 ? 0.41 : n <= 30 ? 0.38 : 0.35;
    const followerViews = round(views * fv);
    const interactions = likes + comments + shares + saves + reposts + replies;
    Object.assign(akun, {
      follows,
      unfollows,
      viewers: round(views * (n <= 7 ? 0.48 : n <= 30 ? 0.4 : 0.3)),
      followerViews,
      nonFollowerViews: views - followerViews,
      interactions,
      saves,
      reposts,
      replies,
      linkTaps: g((d) => d.linkTaps),
    });
    out.push({
      ...base,
      akun,
      viewsByType: pecah(views, [["Reels", 0.61], ["Stories", 0.23], ["Posts", 0.16]]),
      interactionsByType: pecah(interactions, [["Reels", 0.64], ["Posts", 0.27], ["Stories", 0.09]]),
    });
  };
  for (const n of [7, 28, 60, 365]) buat("tiktok", n);
  for (const n of [7, 14, 30, 60, 90]) buat("instagram", n);
  // rentang sebelumnya, seperti kalau minggu/bulan lalu juga di-screenshot
  buat("tiktok", 7, 7);
  buat("tiktok", 28, 28);
  buat("instagram", 7, 7);
  buat("instagram", 30, 30);
  return out;
}
export const DEMO_PERIODE: Periode[] = makePeriode(DAILY);
export const PROFILE = {
  name: "Nayla",
  full: "Nayla Putri",
  handle: "@nayla.kreator",
  email: "nayla.kreator@email.com",
  niche: "Creator economy & brand content",
  weeklyTarget: 6,
  monthlyViews: 420_000,
  monthlyFollowers: 2_600,
  monthlyPosts: 24,
};
