import { PROFILE } from "./demo";
import { DS, dateOf, weekday, type Metrik } from "./dataset";
import { PLATFORM_LABEL } from "./platforms";
import { HARI_PANJANG, shortDate } from "./format";
import type { Audience, Daily, Period, Platform, PlatformFilter, Post, Share } from "./types";
import { lokal } from "./lokal";

export const platformsOf = (f: PlatformFilter): Platform[] => (f === "all" ? DS.platforms : [f]);

/** Rentang `period` hari yang berakhir di hari `akhir` (bawaan: hari data terakhir); offset 1 = rentang sebelumnya. */
export function range(period: Period, offset = 0, akhir = DS.days - 1) {
  const end = akhir - offset * period;
  return { start: end - period + 1, end };
}

export function dailyIn(period: Period, f: PlatformFilter, offset = 0, akhir?: number): Daily[] {
  const { start, end } = range(period, offset, akhir);
  const ps = platformsOf(f);
  return DS.daily.filter((d) => d.day >= start && d.day <= end && ps.includes(d.platform));
}

export function postsIn(period: Period, f: PlatformFilter, offset = 0, akhir?: number): Post[] {
  const { start, end } = range(period, offset, akhir);
  const ps = platformsOf(f);
  return DS.posts.filter((p) => p.day >= start && p.day <= end && ps.includes(p.platform));
}

export function sum<T>(arr: T[], fn: (x: T) => number) {
  return arr.reduce((a, x) => a + fn(x), 0);
}

/** Simpan hanya dihitung dari Instagram; di TikTok angka simpan tidak dipakai. */
export const disimpan = (p: Pick<Post, "saves"> & { platform?: Post["platform"] }) => (p.platform === "tiktok" ? 0 : p.saves);
/** Dibagikan + disimpan (Instagram): tanda konten dianggap berguna. */
export const dibagi = (p: Post) => p.shares + disimpan(p);

export const engagement = (p: Pick<Post, "likes" | "comments" | "shares" | "saves" | "views"> & { platform?: Post["platform"] }) =>
  p.views ? (p.likes + p.comments + p.shares + disimpan(p)) / p.views : 0;

export interface Cakupan {
  /** penuh: semua hari ada angka harian · sebagian: ada hari tanpa data · perkiraan: dari postingan menurut tanggal unggah · kosong */
  status: "penuh" | "sebagian" | "perkiraan" | "kosong";
  /** platform yang angkanya ikut dihitung */
  ikut: Platform[];
  catatan: string[];
  /** keterangan pendek untuk kartu angka */
  singkat?: string;
}
const METRIK: Metrik[] = ["views", "reach", "interactions", "profileVisits", "follows", "net"];
const tglY = (day: number) => dateOf(day).toLocaleDateString(lokal(), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Dari mana angka satu metrik di satu periode berasal, dan apakah lengkap. */
export function cakupan(m: Metrik, period: Period, f: PlatformFilter, offset = 0, akhir?: number): Cakupan {
  const ps = platformsOf(f);
  if (!DS.sumber) return { status: "penuh", ikut: ps, catatan: [] };
  const { start, end } = range(period, offset, akhir);
  const ada = ps.flatMap((p) => (DS.sumber![p]?.[m] ? [[p, DS.sumber![p]![m]!] as const] : []));
  const catatan: string[] = [];
  // follow tanpa unfollow (mis. Instagram lewat login): followers bersih tidak bisa dihitung
  const tanpaNet = m === "net" ? ps.filter((p) => DS.sumber![p]?.follows && !DS.sumber![p]?.net) : [];
  if (tanpaNet.length) catatan.push(`${tanpaNet.map((p) => PLATFORM_LABEL[p]).join(", ")} tidak ikut dihitung: hanya ada jumlah follow baru, tanpa unfollow.`);
  if (!ada.length) return { status: "kosong", ikut: [], catatan, singkat: tanpaNet.length ? "Hanya ada follow baru, tanpa unfollow" : undefined };
  const harian = ada.filter(([, s]) => s.jenis === "harian");
  if (!harian.length)
    // angka seumur postingan BUKAN angka periode: tidak dipakai sebagai total periode (tidak ada di aplikasinya)
    return {
      status: "kosong",
      ikut: [],
      catatan: [...catatan, `${ada.map(([p]) => PLATFORM_LABEL[p]).join(", ")}: belum ada angka per hari. Angka periode ada di Ringkasan (dari screenshot atau isian di Impor data).`],
      singkat: "Belum ada angka per hari",
    };
  const luar = ada.filter(([, s]) => s.jenis !== "harian").map(([p]) => PLATFORM_LABEL[p]);
  if (luar.length) catatan.push(`${luar.join(", ")} tidak ikut dihitung: belum ada angka per hari, hanya angka per postingan.`);
  let singkat: string | undefined = luar.length || tanpaNet.length ? `Tanpa ${[...luar, ...tanpaNet.map((p) => PLATFORM_LABEL[p])].join(", ")}` : undefined;
  let penuh = true;
  let isi = false;
  const n = end - start + 1;
  for (const [p, s] of harian) {
    if (s.jenis !== "harian") continue;
    let k = 0;
    for (let d = start; d <= end; d++) if (s.hari.has(d)) k++;
    if (k) isi = true;
    if (k < n) {
      penuh = false;
      const hs = [...s.hari];
      catatan.push(`${PLATFORM_LABEL[p]}: angka per hari hanya ada untuk ${k} dari ${n} hari (tersedia ${tglY(Math.min(...hs))} – ${tglY(Math.max(...hs))}).`);
      singkat = k ? `${PLATFORM_LABEL[p]}: hanya ${k} dari ${n} hari ada datanya` : `${PLATFORM_LABEL[p]}: belum ada data di periode ini`;
    }
  }
  return { status: !isi ? "kosong" : penuh ? "penuh" : "sebagian", ikut: harian.map(([p]) => p), catatan, singkat };
}

/** Dua angka boleh dibandingkan hanya kalau sumbernya sama dan sama-sama lengkap. */
export const sebanding = (a?: Cakupan, b?: Cakupan) =>
  !!a && !!b && a.status === b.status && (a.status === "penuh" || a.status === "perkiraan") && a.ikut.join() === b.ikut.join();

/** Perubahan relatif, hanya kalau kedua angka sebanding. */
export const banding = (a: number, b: number | undefined, ca?: Cakupan, cb?: Cakupan) => (b && sebanding(ca, cb) ? (a - b) / Math.abs(b) : undefined);
/** Semua catatan unik dari beberapa cakupan. */
export const semuaCatatan = (...cs: (Cakupan | undefined)[]) => [...new Set(cs.flatMap((c) => c?.catatan ?? []))];

export function totals(period: Period, f: PlatformFilter, offset = 0) {
  const d = dailyIn(period, f, offset);
  const cov = Object.fromEntries(METRIK.map((m) => [m, cakupan(m, period, f, offset)])) as Record<Metrik, Cakupan>;
  const of = (m: Metrik, get: (x: Daily) => number) => sum(d.filter((x) => cov[m].ikut.includes(x.platform)), get);
  const views = of("views", (x) => x.views);
  const interactions = of("interactions", (x) => x.interactions);
  // ER hanya dari platform yang punya views DAN interaksi dari sumber yang sama
  const erP = cov.interactions.ikut.filter((p) => cov.views.ikut.includes(p));
  const erV = sum(d.filter((x) => erP.includes(x.platform)), (x) => x.views);
  const erI = sum(d.filter((x) => erP.includes(x.platform)), (x) => x.interactions);
  const adaNet = cov.net.status !== "kosong";
  return {
    views,
    reach: of("reach", (x) => x.reach),
    interactions,
    er: erV ? erI / erV : 0,
    follows: adaNet ? of("net", (x) => x.follows) : of("follows", (x) => x.follows),
    unfollows: of("net", (x) => x.unfollows),
    netFollowers: of("net", (x) => x.follows - x.unfollows),
    profileVisits: of("profileVisits", (x) => x.profileVisits),
    linkTaps: sum(d, (x) => x.linkTaps),
    posts: postsIn(period, f, offset).length,
    cov,
  };
}

/** Deret harian per platform, untuk grafik garis. */
export function seriesByDay(period: Period, f: PlatformFilter, key: keyof Daily = "views", akhir?: number) {
  const { start, end } = range(period, 0, akhir);
  const labels: string[] = [];
  for (let d = start; d <= end; d++) labels.push(shortDate(dateOf(d)));
  const m: Metrik | undefined = ({ views: "views", reach: "reach", interactions: "interactions", profileVisits: "profileVisits", follows: "follows", unfollows: "net" } as Partial<Record<keyof Daily, Metrik>>)[key];
  const semua = platformsOf(f);
  // grafik per hari: platform yang angkanya dari postingan (menurut tanggal unggah) tidak dicampur dengan yang benar-benar harian
  // tanpa angka harian asli tidak ada grafik per hari (tidak dikarang dari tanggal unggah postingan)
  let ps = m && DS.sumber ? semua.filter((p) => DS.sumber![p]?.[m]?.jenis === "harian") : semua;
  // follow: kalau ada platform yang punya follow+unfollow, platform yang hanya punya follow tidak dicampur (sama seperti totals)
  if (key === "follows" && DS.sumber && ps.some((p) => DS.sumber![p]?.net)) ps = ps.filter((p) => DS.sumber![p]?.net);
  const series = ps.map((p) => ({
    platform: p,
    values: (() => {
      const m = new Map(DS.daily.filter((x) => x.platform === p && x.day >= start && x.day <= end).map((x) => [x.day, x[key] as number]));
      return Array.from({ length: end - start + 1 }, (_, k) => m.get(start + k) ?? 0);
    })(),
  }));
  return { labels, series };
}

export function sparkline(period: Period, f: PlatformFilter, key: keyof Daily) {
  const { series } = seriesByDay(period, f, key);
  const n = series[0]?.values.length ?? 0;
  return Array.from({ length: n }, (_, i) => series.reduce((a, s) => a + s.values[i], 0));
}

/** Per hari di periode: apakah ada angka metrik ini (dari platform yang ikut dihitung). Tanpa info sumber (demo) selalu true. */
export function hariAda(m: Metrik, period: Period, f: PlatformFilter, akhir?: number) {
  const { start, end } = range(period, 0, akhir);
  const c = cakupan(m, period, f, 0, akhir);
  return Array.from({ length: end - start + 1 }, (_, k) =>
    !DS.sumber || c.ikut.some((p) => {
      const s = DS.sumber![p]?.[m];
      return s?.jenis === "postingan" || (s?.jenis === "harian" && s.hari.has(start + k));
    }),
  );
}

/** Angka follow/unfollow yang tersedia: "kotor" (follow & unfollow terpisah), "bersih" (hanya selisih per hari), "follow" (hanya follow baru), atau null. */
export function jenisFollow(f: PlatformFilter): "kotor" | "bersih" | "follow" | null {
  const ps = platformsOf(f);
  if (!DS.sumber) return "kotor";
  const net = ps.map((p) => DS.sumber![p]?.net).filter((s) => s?.jenis === "harian");
  if (net.length) return net.some((s) => s?.jenis === "harian" && s.bersih) ? "bersih" : "kotor";
  return ps.some((p) => DS.sumber![p]?.follows) ? "follow" : null;
}

export function followersNow(f: PlatformFilter) {
  return sum(platformsOf(f), (p) => DS.daily.filter((d) => d.platform === p).at(-1)?.followers ?? 0);
}

const EMPTY_ACTIVE = () => Array.from({ length: 7 }, () => new Array(24).fill(0));

/** Gabungkan audiens beberapa platform, ditimbang jumlah followers. null kalau belum ada data audiens. */
export function audienceOf(f: PlatformFilter): (Audience & { platforms: Platform[] }) | null {
  const ps = platformsOf(f).filter((p) => DS.audience[p]);
  if (!ps.length) return null;
  const fill = (a: Audience): Audience => ({ ...a, gender: a.gender ?? [], age: a.age ?? [], countries: a.countries ?? [], cities: a.cities ?? [], active: a.active ?? EMPTY_ACTIVE() });
  if (ps.length === 1) return { ...fill(DS.audience[ps[0]]!), platforms: ps };
  const auds = ps.map((p) => fill(DS.audience[p]!));
  const weight = (a: Audience) => a.followers || 1;
  const total = sum(auds, weight);
  const merge = (pick: (a: Audience) => Share[]): Share[] => {
    const parts = auds.filter((a) => pick(a).length);
    const tw = sum(parts, weight) || 1;
    const m = new Map<string, number>();
    for (const a of parts) for (const s of pick(a)) m.set(s.label, (m.get(s.label) ?? 0) + (s.pct * weight(a)) / tw);
    const arr = [...m.entries()].map(([label, pct]) => ({ label, pct }));
    const other = arr.filter((x) => x.label === "Lainnya");
    return [...arr.filter((x) => x.label !== "Lainnya").sort((a, b) => b.pct - a.pct), ...other];
  };
  const active = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => sum(auds, (a) => (a.active[d][h] * weight(a)) / total)));
  const ageOrder = ["13–17", "18–24", "25–34", "35–44", "45–54", "55+"];
  const nv = auds.filter((a) => a.newViewers !== undefined);
  return {
    platform: ps[0],
    platforms: ps,
    followers: sum(auds, (a) => a.followers),
    gender: merge((a) => a.gender),
    age: merge((a) => a.age).sort((a, b) => ageOrder.indexOf(a.label) - ageOrder.indexOf(b.label)),
    countries: merge((a) => a.countries),
    cities: merge((a) => a.cities),
    active,
    newViewers: nv.length ? sum(nv, (a) => a.newViewers!) / nv.length : undefined,
  };
}

/** Rata-rata views per hari x blok 3 jam, dari postingan. */
export function bestTimes(posts: Post[]) {
  const blocks = ["06–09", "09–12", "12–15", "15–18", "18–21", "21–24"];
  const acc = Array.from({ length: 7 }, () => blocks.map(() => ({ v: 0, n: 0 })));
  for (const p of posts) {
    const b = Math.min(5, Math.max(0, Math.floor((p.hour - 6) / 3)));
    const wd = weekday(p.day);
    acc[wd][b].v += p.views;
    acc[wd][b].n += 1;
  }
  const grid = acc.map((row) => row.map((c) => (c.n ? c.v / c.n : 0)));
  let best = { d: 0, b: 0, v: 0 };
  grid.forEach((row, d) => row.forEach((v, b) => v > best.v && (best = { d, b, v })));
  return { blocks, grid, best };
}

export function consistency(f: PlatformFilter, weeks: number, target: number) {
  const out: { week: number; posts: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = DS.days - 1 - w * 7;
    const start = end - 6;
    out.push({ week: weeks - w, posts: DS.posts.filter((p) => p.day >= start && p.day <= end && platformsOf(f).includes(p.platform)).length });
  }
  const hit = out.filter((w) => w.posts >= target).length;
  return { weeks: out, hit, rate: hit / weeks };
}

/* ---------- Tambahan untuk dashboard lengkap ---------- */

export function funnel(period: Period, f: PlatformFilter) {
  const t = totals(period, f);
  return [
    { label: "Views", value: t.views, hint: "konten ditonton" },
    { label: "Interaksi", value: t.interactions, hint: f === "tiktok" ? "suka, komentar, bagikan" : "suka, komentar, bagikan, simpan" },
    { label: "Kunjungan profil", value: t.profileVisits, hint: "penasaran siapa kamu" },
    { label: "Follow", value: t.follows, hint: "jadi followers" },
  ].filter((s, i) => i === 0 || s.value > 0); // langkah tanpa data (mis. kunjungan profil tidak ada di file) tidak ditampilkan
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function calendarDays(f: PlatformFilter, hari = 365, akhir = DS.days - 1) {
  const ps = platformsOf(f);
  const n = Math.min(akhir + 1, hari);
  return Array.from({ length: n }, (_, i) => {
    const day = akhir - n + 1 + i;
    const posts = DS.posts.filter((p) => p.day === day && ps.includes(p.platform));
    const d = dateOf(day);
    return { label: shortDate(d), weekday: weekday(day), month: BULAN[d.getUTCMonth()], posts: posts.length, views: sum(posts, (p) => p.views) };
  });
}

export function avgViewsByPlatform() {
  const m = {} as Record<Platform, number>;
  for (const p of DS.platforms) {
    const ps = DS.posts.filter((x) => x.platform === p);
    m[p] = sum(ps, (x) => x.views) / Math.max(1, ps.length);
  }
  return m;
}

export function median(a: number[]) {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0;
}

/** n postingan terakhir (lama → baru) dibanding median views platformnya sendiri. Median tidak terseret satu video viral. */
export function vsMedian(f: PlatformFilter, n = 10, hari = DS.days, akhir = DS.days - 1) {
  const med = {} as Record<Platform, number>;
  for (const p of DS.platforms) med[p] = median(DS.posts.filter((x) => x.platform === p).map((x) => x.views));
  const ps = DS.posts
    .filter((p) => platformsOf(f).includes(p.platform) && p.day > akhir - hari && p.day <= akhir)
    .sort((a, b) => a.day - b.day || a.hour - b.hour)
    .slice(-n);
  return ps.map((p) => ({ post: p, ratio: p.views / Math.max(1, med[p.platform]) }));
}

export function platformShare(period: Period) {
  const rows = (key: keyof Daily) =>
    DS.platforms.map((p) => ({ platform: p, v: sum(dailyIn(period, p), (d) => d[key] as number) }));
  const norm = (arr: { platform: Platform; v: number }[]) => {
    const t = sum(arr, (x) => x.v) || 1;
    return arr.map((x) => ({ platform: x.platform, pct: x.v / t }));
  };
  return [
    { label: "Views", parts: norm(rows("views")) },
    { label: "Interaksi", parts: norm(rows("interactions")) },
    { label: "Follow baru", parts: norm(rows("follows")) },
  ];
}

/** Bulan berjalan (1–26 Nov) dibanding target bulanan. */
const sig2 = (v: number) => {
  if (v <= 0) return 0;
  const m = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1);
  return Math.ceil(v / m) * m;
};

/** Target bulanan: isian pengguna, kalau kosong otomatis = rata-rata 3 bulan sebelumnya + 10%. */
export function goalTargets(f: PlatformFilter, custom = true) {
  const ps = platformsOf(f);
  const share = f === "all" || DS.platforms.length === 1 ? 1 : 0;
  const t = (custom && DS.target) || {};
  if (DS.demo && !t.views && !t.followers && !t.posts) {
    const s = f === "all" ? 1 : 1 / 2.2;
    return { views: PROFILE.monthlyViews * s, followers: PROFILE.monthlyFollowers * s, posts: Math.round(PROFILE.monthlyPosts * s), auto: false };
  }
  const end = dateOf(DS.days - 1);
  const dayAt = (ms: number) => DS.days - 1 - Math.round((DS.last - ms) / 86400000);
  const months = [1, 2, 3]
    .map((i) => [dayAt(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - i, 1)), dayAt(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - i + 1, 1)) - 1])
    .filter(([s]) => s >= 0);
  const avg = (fn: (s: number, e: number) => number) => (months.length ? months.reduce((a, [s, e]) => a + fn(s, e), 0) / months.length : 0);
  const inR = (s: number, e: number) => DS.daily.filter((x) => x.day >= s && x.day <= e && ps.includes(x.platform));
  const allPosts = DS.posts.filter((p) => ps.includes(p.platform));
  const autoPosts = sig2(avg((s, e) => DS.posts.filter((p) => p.day >= s && p.day <= e && ps.includes(p.platform)).length) * 1.1) || 8;
  const posts = (share && t.posts) || autoPosts;
  const perPost = (k: (p: Post) => number) => sum(allPosts, k) / Math.max(1, allPosts.length);
  const sorted = allPosts.map((p) => p.views).sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  // Tanpa riwayat 3 bulan: median views per postingan × target postingan (median tidak terseret satu video viral)
  const autoViews = sig2(avg((s, e) => sum(inR(s, e), (x) => x.views)) * 1.1) || sig2(median * posts);
  const autoFollowers = sig2(avg((s, e) => sum(inR(s, e), (x) => x.follows - x.unfollows)) * 1.1) || sig2(perPost((p) => p.newFollowers) * posts) || 100;
  return {
    views: (share && t.views) || autoViews,
    followers: (share && t.followers) || autoFollowers,
    posts,
    auto: !(share && (t.views || t.followers || t.posts)),
  };
}

export function monthGoals(f: PlatformFilter) {
  const ps = platformsOf(f);
  const end = dateOf(DS.days - 1);
  const dayOfMonth = end.getUTCDate();
  const start = DS.days - dayOfMonth;
  const d = DS.daily.filter((x) => x.day >= start && ps.includes(x.platform));
  const daysInMonth = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  const t = goalTargets(f);
  return {
    dayOfMonth,
    daysInMonth,
    auto: t.auto,
    views: { value: sum(d, (x) => x.views), target: t.views },
    followers: { value: sum(d, (x) => x.follows - x.unfollows), target: t.followers },
    posts: { value: DS.posts.filter((p) => p.day >= start && ps.includes(p.platform)).length, target: t.posts },
  };
}

/** Target post per minggu (untuk konsistensi). */
export const weeklyTarget = (f: PlatformFilter) => (DS.demo && !DS.target?.posts ? (f === "all" ? PROFILE.weeklyTarget : Math.ceil(PROFILE.weeklyTarget / 2)) : Math.max(1, Math.round(goalTargets(f).posts / 4.3)));

/** Puncak views harian beserta postingan penyebabnya (untuk anotasi grafik). */
export function peaks(period: Period, f: PlatformFilter, k = 2, akhir?: number) {
  const { start } = range(period, 0, akhir);
  const { series } = seriesByDay(period, f, "views", akhir);
  if (!series.length) return [];
  const tot = series[0].values.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
  const idx = tot.map((v, i) => ({ v, i })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const chosen: number[] = [];
  for (const c of idx) {
    if (chosen.length >= k) break;
    if (chosen.every((x) => Math.abs(x - c.i) > Math.max(3, tot.length / 8))) chosen.push(c.i);
  }
  return chosen.map((i) => {
    const day = start + i;
    const cause = DS.posts.filter((p) => platformsOf(f).includes(p.platform) && p.day <= day && p.day >= day - 2).sort((a, b) => b.views - a.views)[0];
    return { i, text: cause ? `“${cause.title}”` : "Puncak" };
  });
}

export function milestones(f: PlatformFilter) {
  const ps = platformsOf(f);
  const out: { day: number; title: string; sub: string }[] = [];
  for (const p of ps) {
    const d = DS.daily.filter((x) => x.platform === p && x.followers > 0);
    if (!d.length) continue;
    const startK = Math.floor(d[0].followers / 1000);
    const endK = Math.floor(d.at(-1)!.followers / 1000);
    for (let k = startK + 1; k <= endK; k++) {
      const hit = d.find((x) => x.followers >= k * 1000);
      if (hit && k % (p === "youtube" ? 1 : 2) === 0) out.push({ day: hit.day, title: `${k} rb followers ${p === "tiktok" ? "TikTok" : p === "instagram" ? "Instagram" : "YouTube"}`, sub: "Tembus angka bulat" });
    }
  }
  const best = DS.posts.filter((p) => ps.includes(p.platform)).sort((a, b) => b.views - a.views)[0];
  if (best) out.push({ day: best.day, title: `Rekor views: ${best.title}`, sub: `${new Intl.NumberFormat(lokal()).format(best.views)} views` });
  const lv = [...DS.lives].sort((a, b) => b.peak - a.peak)[0];
  if (ps.includes("tiktok") && lv) {
    out.push({ day: lv.day, title: `LIVE terbesar: ${lv.title.replace("Live: ", "")}`, sub: `${lv.peak} penonton di puncak` });
  }
  const bestDay = [...Array(DS.days).keys()]
    .map((day) => ({ day, v: sum(DS.daily.filter((x) => x.day === day && ps.includes(x.platform)), (x) => x.views) }))
    .sort((a, b) => b.v - a.v)[0];
  if (bestDay && bestDay.v > 0) out.push({ day: bestDay.day, title: `Hari terbaik: ${HARI_PANJANG[weekday(bestDay.day)]}, ${shortDate(dateOf(bestDay.day))}`, sub: `${new Intl.NumberFormat(lokal()).format(bestDay.v)} views dalam sehari` });
  return out.sort((a, b) => b.day - a.day).slice(0, 6);
}

/** Piramida umur × gender (perkiraan dari porsi umur dan gender). */
export function ageGender(a: Audience) {
  const f = a.gender.find((g) => g.label === "Perempuan")?.pct ?? 0.5;
  const tilt = [0.06, 0.04, 0, -0.04, -0.07, -0.09];
  return a.age.map((g, i) => {
    const fs = Math.min(0.97, Math.max(0.05, f + (tilt[i] ?? 0)));
    return { label: g.label, f: g.pct * fs, m: g.pct * (1 - fs) };
  });
}
