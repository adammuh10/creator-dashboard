"use client";
// Baca screenshot insight (TikTok Studio, dll.) lewat /api/screenshot, lalu
// cocokkan hasilnya ke data yang sudah ada di dashboard.
import type { AudPart, ImpAud, ImpDaily, ImpPost } from "./importer";
import { platformDariTeks } from "./bukti-platform";
import { TANPA_TANGGAL, dariKembar, dariTeks, kunciTipe, sumberTersimpan, type Rentang } from "./bukti-periode";
import { AKUN, labelPeriode, selisihHari, simpanAudiens, simpanPeriode, tambahHari, type AkunKey, type AudMeta, type Periode } from "./periode";
import { supabase } from "./supabase";
import type { Platform } from "./types";

type Num = number | null;
export type Ekstrak = {
  kind: "video" | "posts" | "account" | "followers" | "viewers" | "other";
  platform: Platform | "unknown";
  /** dari mana platform diketahui: tulisan khas di layar, tebakan AI saja, atau dipilih pengguna */
  platformDari: { bukti: string[] } | { ai: Platform | "unknown" } | "pengguna";
  /** judul, tab, dan judul bagian di layar, disalin apa adanya oleh AI */
  uiTexts: string[] | null;
  /** rentang yang ditulis AI; setelah tentukanPeriode() berisi rentang yang terbukti beserta buktinya */
  period: { days: Num; start: string | null; end: string | null; bukti?: string[]; kira?: string; alasan?: string; dipilih?: boolean };
  /** semua tulisan tanggal di layar, disalin apa adanya (pilihan rentang, label sumbu, "vs. Oct 10") */
  dateTexts: string[] | null;
  /** nomor urut screenshot dalam satu kiriman (dari AI) */
  n: number | null;
  video: {
    caption: string | null; postedDate: string | null; durationSec: Num; views: Num; likes: Num;
    comments: Num; shares: Num; saves: Num; reach: Num; profileVisits: Num;
    newFollowers: Num; avgWatchSec: Num; completionPct: Num;
  };
  /** daftar postingan (tab Konten) */
  posts: { caption: string | null; postedDate: string | null; views: Num; likes: Num; comments: Num; shares: Num; saves: Num }[];
  /** angka total akun untuk rentang di atas */
  account: Record<AkunKey, Num> & { viewsByType: { label: string; value: number }[]; interactionsByType: { label: string; value: number }[]; trafficSources?: Sh[]; searchQueries?: Sh[]; /** angka yang di layar ditulis singkat (11,2 rb) */ rounded?: AkunKey[] };
  /** citiesOf: negara yang daftar kotanya ditampilkan (TikTok: kota per negara); null = kota dari semua penonton */
  audience: { gender: Sh[]; age: Sh[]; countries: Sh[]; cities: Sh[]; citiesOf: string | null; newViewersPct: Num; activeHours: number[]; activeDay: string | null; utcOffset: Num };
  reason: string;
};
type Sh = { label: string; pct: number };

export const isImage = (f: File) => /^image\/(png|jpe?g|webp|heic|heif)$/i.test(f.type) || /\.(png|jpe?g|webp|heic)$/i.test(f.name);

export async function ssEnabled(): Promise<boolean> {
  try {
    const r = await fetch("/api/screenshot", { cache: "no-store" });
    return Boolean((await r.json()).enabled);
  } catch {
    return false;
  }
}

/** Perkecil ke sisi terpanjang 1568 px (ukuran yang dibaca model) dan jadikan JPEG. */
export async function kecilkan(f: File): Promise<{ data: string; mediaType: "image/jpeg" }> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, 1568 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const url = c.toDataURL("image/jpeg", 0.85);
  return { data: url.slice(url.indexOf(",") + 1), mediaType: "image/jpeg" };
}

export async function bacaSS(f: File): Promise<Ekstrak> {
  const { data: s } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
  if (!s.session) throw new Error("Masuk dulu ke akun Creator Dashboard.");
  let img;
  try {
    img = await kecilkan(f);
  } catch {
    throw new Error("Gambar ini tidak bisa dibuka. Pakai screenshot PNG atau JPG.");
  }
  const r = await fetch("/api/screenshot", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session.access_token}` },
    body: JSON.stringify({ image: img.data, mediaType: img.mediaType, today: new Date().toLocaleDateString("sv-SE") }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Screenshot belum bisa dibaca. Coba lagi.");
  return rapikan(j);
}

/* ---------- Cocokkan ke data ---------- */
const kata = (t: string) => new Set(t.toLowerCase().replace(/#\S+/g, " ").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));
const hari = (a: string, b: string) => Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 864e5;

function cocokkan(v: Ekstrak["video"], list: ImpPost[]): ImpPost | null {
  let best: ImpPost | null = null;
  let top = 0;
  const kv = v.caption ? kata(v.caption) : null;
  for (const p of list) {
    let sc = 0;
    if (v.postedDate) { const d = hari(v.postedDate, p.date); sc += d < 0.5 ? 3 : d <= 1 ? 2 : 0; }
    if (kv?.size) {
      const kp = kata(p.title + " " + (p.tags ?? []).join(" "));
      const sama = [...kv].filter((w) => kp.has(w)).length;
      sc += 4 * (sama / Math.max(1, Math.min(kv.size, kp.size || 1)));
    }
    if (v.views && p.views) sc += 2 * (Math.min(v.views, p.views) / Math.max(v.views, p.views));
    if (v.durationSec && p.durationSec && Math.abs(v.durationSec - p.durationSec) <= 1) sc += 1;
    if (sc > top) { top = sc; best = p; }
  }
  return top >= 3 ? best : null;
}

const LABEL_VIDEO: [keyof Ekstrak["video"], string][] = [
  ["saves", "simpan"], ["profileVisits", "kunjungan profil"], ["views", "views"], ["likes", "suka"],
];
// Persentase dari layar dipakai apa adanya (kota/negara teratas totalnya < 100%); dinormalkan hanya kalau totalnya aneh.
const pctShares = (x: Sh[], age = false) => {
  const sum = x.reduce((a, b) => a + b.pct, 0);
  const t = sum > 0 && sum <= 1.05 ? 1 : sum > 1.05 && sum <= 105 ? 100 : sum || 1;
  return x.filter((s) => s.label && s.pct > 0).map((s) => ({ label: age ? s.label.replace(/\s*-\s*/, "–") : s.label.trim(), pct: s.pct / t }));
};
const GENDER = (l: string) => (/^(pria|laki|male|men|man|cowo|m$)/i.test(l.trim()) ? "Laki-laki" : /^(wanita|perempuan|female|women|woman|cewe|f$|w$)/i.test(l.trim()) ? "Perempuan" : "Lainnya");
const HARI: [RegExp, number][] = [[/^(mo|m$|sen)/i, 0], [/^(tu|sel)/i, 1], [/^(we|w$|rab)/i, 2], [/^(th|kam)/i, 3], [/^(fr|f$|jum)/i, 4], [/^(sa|sab)/i, 5], [/^(su|min|ahad)/i, 6]];

/** Jam aktif dari layar (8 batang per 3 jam atau 24 batang) ke 24 jam zona waktu pengguna, 0..1. */
function jamLokal(vals: number[], utcOffset: Num): number[] | null {
  if (vals.length !== 24 && !(vals.length >= 4 && 24 % vals.length === 0)) return null;
  const per = 24 / vals.length;
  const x = Array.from({ length: 24 }, (_, h) => vals[Math.floor(h / per)] ?? 0);
  const m = Math.max(...x) || 1;
  const geser = utcOffset === null ? 0 : Math.round(-new Date().getTimezoneOffset() / 60 - utcOffset);
  const out = new Array(24).fill(0);
  x.forEach((v, h) => (out[(((h + geser) % 24) + 24) % 24] = Math.max(0, Math.min(1, v / m))));
  return out;
}

export interface Konteks {
  posts: ImpPost[];
  daily: ImpDaily[];
  aud: ImpAud;
  audMeta: Partial<Record<Platform, AudMeta>>;
  periode: Periode[];
  today: string;
  /** pilihan pengguna untuk rentang yang angkanya bentrok dengan data tersimpan, per id periode */
  pilihan?: Record<string, "ganti" | "biarkan">;
}
export type Terapan =
  | { gagal: string }
  | {
      platform: Platform;
      status: "tersimpan" | "dilewati";
      ringkas: string;
      catatan: string[];
      posts?: ImpPost[];
      aud?: AudPart;
      audMeta?: AudMeta;
      periode?: Periode[];
      /** rentang angka akun beserta buktinya, atau alasan kenapa tidak disimpan */
      rentang?: { label: string; bukti: string[]; kira?: string; dipilih?: boolean } | { tidak: string };
      /** angka di rentang yang sama berbeda dengan yang tersimpan: tunggu pilihan pengguna */
      konflik?: { id: string; label: string; beda: string[] };
    };

const KUMULATIF = ["views", "likes", "comments", "shares", "saves", "reach", "profileVisits", "newFollowers"] as const;

/** Tempel angka baru ke postingan. Angka kumulatif yang lebih kecil dari data tersimpan dianggap salah baca/lebih lama. */
function tempel(p: ImpPost, v: Partial<Record<(typeof KUMULATIF)[number] | "avgWatchSec" | "completion" | "durationSec", number | undefined>>, catatan: string[]) {
  const out: ImpPost = { ...p };
  for (const [k, x] of Object.entries(v) as [keyof typeof v, number | undefined][]) {
    if (x === undefined || !Number.isFinite(x) || x < 0) continue;
    const lama = (p as unknown as Record<string, number | undefined>)[k];
    if ((KUMULATIF as readonly string[]).includes(k) && lama !== undefined && lama > x * 1.02 + 1) {
      catatan.push(`"${p.title.slice(0, 30)}": ${k} ${x.toLocaleString("id-ID")} lebih kecil dari yang tersimpan (${lama.toLocaleString("id-ID")}), tetap memakai yang tersimpan.`);
      continue;
    }
    (out as unknown as Record<string, number>)[k] = x;
  }
  return out;
}

/** Ubah hasil baca menjadi perubahan data, setelah dicek dengan data yang sudah ada. Tidak mengubah apa pun sendiri. */
export function terapkan(e: Ekstrak, k: Konteks): Terapan {
  if (e.kind === "other") return { gagal: `Bukan halaman analitik yang dikenali${e.reason ? `: ${e.reason}` : ""}.` };
  const platform: Platform = e.platform === "unknown" ? "tiktok" : e.platform;
  const nama = platform === "tiktok" ? "TikTok" : platform[0].toUpperCase() + platform.slice(1);
  const p0 = e.period;
  const rentang: Rentang | null = p0.start && p0.end ? { start: p0.start, end: p0.end, days: p0.days ?? selisihHari(p0.end, p0.start) + 1 } : null;
  const catatan: string[] = [];
  if (rentang && selisihHari(k.today, rentang.end) > 7) catatan.push(`Rentang ini berakhir ${labelPeriode(rentang).split(" – ")[1].replace(/ \(.*/, "")}, bukan kemarin. Screenshot lama?`);
  const bagian: string[] = [];
  let simpan = false;
  const out: Extract<Terapan, { platform: Platform }> = { platform, status: "dilewati", ringkas: "", catatan };
  const ok = (x: Num) => (x !== null && Number.isFinite(x) && x >= 0 ? x : undefined);
  const milik = k.posts.filter((x) => x.platform === platform);

  // 1. Postingan: satu video, atau daftar di tab Konten
  const daftar = e.kind === "video" ? [{ ...e.video }] : e.posts;
  if (daftar.length) {
    const ubah: ImpPost[] = [];
    const tak: string[] = [];
    let sama = 0;
    for (const v of daftar) {
      const vv = { ...e.video, ...v } as Ekstrak["video"];
      const p = cocokkan(vv, milik.map((x) => ubah.find((u) => u.k === x.k) ?? x));
      if (!p) { tak.push(v.caption ? `"${v.caption.slice(0, 30)}"` : "satu postingan"); continue; }
      const patch = tempel(p, {
        views: ok(vv.views), likes: ok(vv.likes), comments: ok(vv.comments), shares: ok(vv.shares), saves: ok(vv.saves), reach: ok(vv.reach),
        profileVisits: ok(vv.profileVisits), newFollowers: ok(vv.newFollowers), avgWatchSec: ok(vv.avgWatchSec),
        completion: ok(vv.completionPct) !== undefined ? vv.completionPct! / 100 : undefined, durationSec: ok(vv.durationSec),
      }, catatan);
      const isi = LABEL_VIDEO.filter(([f]) => ok(vv[f] as Num) !== undefined).map(([, l]) => l);
      if (!isi.length) continue;
      if (JSON.stringify(patch) === JSON.stringify(p)) { sama++; continue; }
      ubah.push(patch);
      if (e.kind === "video") bagian.push(`Video "${p.title.slice(0, 36)}" (${p.date}): ${isi.slice(0, 5).join(", ")}`);
    }
    if (e.kind === "posts" && ubah.length) bagian.push(`${ubah.length} postingan diperbarui`);
    if (sama) bagian.push(`${sama} postingan sudah sama dengan yang tersimpan`);
    if (tak.length) catatan.push(`${tak.join(", ")} belum ada di dashboard. Hubungkan akun atau impor daftar konten dulu.`);
    if (ubah.length) { out.posts = ubah; simpan = true; }
    else if (e.kind === "video" || e.kind === "posts") {
      if (tak.length && !sama) return { gagal: `Postingan ${nama} di screenshot ini belum ada di dashboard. Hubungkan akun atau impor daftar konten dulu, lalu upload lagi.` };
    }
  }

  // 2. Angka total akun untuk satu rentang
  const akun: Periode["akun"] = {};
  for (const key of Object.keys(AKUN) as AkunKey[]) {
    const x = e.account[key];
    if (x !== null && Number.isFinite(x)) akun[key] = key === "unfollows" ? Math.abs(x) : x;
  }
  const tipe = (l: { label: string; value: number }[]) => (l.length ? Object.fromEntries(l.map((x) => [x.label, x.value])) : undefined);
  const vbt = tipe(e.account.viewsByType);
  const ibt = tipe(e.account.interactionsByType);
  const trafik = e.account.trafficSources?.length ? pctShares(e.account.trafficSources) : undefined;
  const kueri = e.account.searchQueries?.length ? pctShares(e.account.searchQueries) : undefined;
  if (Object.keys(akun).length || vbt || ibt || trafik || kueri) {
    if (!rentang) {
      out.rentang = { tidak: p0.alasan ?? "Rentang tanggalnya tidak terlihat." };
      bagian.push("Angka total akun tidak disimpan: rentangnya tidak terbukti");
    } else {
      out.rentang = { label: labelPeriode(rentang), bukti: p0.bukti ?? [], kira: p0.kira, dipilih: p0.dipilih };
      const id = `${platform}|${rentang.start}|${rentang.end}`;
      const bulat = (e.account.rounded ?? []).filter((x) => akun[x] !== undefined);
      const inc: Periode = { id, platform, ...rentang, savedAt: k.today, akun, viewsByType: vbt, interactionsByType: ibt, ...(trafik ? { trafik } : {}), ...(kueri ? { kueri } : {}), ...(bulat.length ? { bulat } : {}) };
      const h = simpanPeriode(k.periode, inc, k.daily, k.pilihan?.[id]);
      catatan.push(...h.catatan);
      if (h.status === "konflik") out.konflik = { id, label: labelPeriode(rentang), beda: h.beda ?? [] };
      else if (h.status !== "sama") { out.periode = h.list; simpan = true; }
      const apa = [...Object.keys(akun).map((x) => AKUN[x as AkunKey]), ...(vbt ? ["views per jenis konten"] : []), ...(ibt ? ["interaksi per jenis konten"] : []), ...(trafik ? ["sumber lalu lintas"] : []), ...(kueri ? ["kueri pencarian"] : [])];
      bagian.push(`Akun ${labelPeriode(rentang)}: ${apa.slice(0, 4).join(", ")}${h.status === "sama" ? " (sudah ada)" : h.status === "diperbarui" ? " (diganti)" : h.status === "dilengkapi" ? " (dilengkapi)" : h.status === "konflik" ? " (berbeda dengan yang tersimpan)" : ""}`);
    }
  }

  // 3. Audiens: potret per tanggal akhir rentang
  const a = e.audience;
  const inc: AudPart = {};
  if (a.gender.length) inc.gender = pctShares(a.gender.map((x) => ({ ...x, label: GENDER(x.label) })));
  if (a.age.length) inc.age = pctShares(a.age, true);
  if (a.countries.length) inc.countries = pctShares(a.countries);
  if (a.cities.length) {
    // Kota per negara (TikTok): hanya kota di negara penonton terbanyak yang dipakai. Persen kota di negara lain
    // dihitung dari penonton negara itu saja, jadi kalau dicampur "Coslada 67%" bisa jadi kota teratas.
    const negara = (inc.countries ?? k.aud[platform]?.countries ?? []).slice().sort((x, y) => y.pct - x.pct)[0]?.label;
    const sama = (x: string, y: string) => x.trim().toLowerCase() === y.trim().toLowerCase();
    if (a.citiesOf && negara && !sama(a.citiesOf, negara))
      catatan.push(`Kota di ${a.citiesOf} tidak disimpan: persennya dihitung dari penonton di ${a.citiesOf} saja. Yang dipakai kota di ${negara}, negara penonton terbanyakmu.`);
    else {
      inc.cities = pctShares(a.cities);
      if (a.citiesOf && !negara) catatan.push(`Kota yang tersimpan adalah kota di ${a.citiesOf}.`);
    }
  }
  if (a.newViewersPct !== null && a.newViewersPct >= 0 && a.newViewersPct <= 100) inc.newViewers = a.newViewersPct / 100;
  const jam = a.activeHours.length ? jamLokal(a.activeHours, a.utcOffset) : null;
  const day = a.activeDay ? HARI.find(([r]) => r.test(a.activeDay!.trim()))?.[1] : undefined;
  if (jam && day === undefined) catatan.push("Jam aktif tidak disimpan: harinya tidak terlihat di screenshot. Pilih satu hari di grafiknya, lalu screenshot lagi.");
  if (Object.keys(inc).length || (jam && day !== undefined)) {
    const asOf = rentang?.end ?? tambahHari(k.today, -1);
    // TikTok memisahkan tab Penonton (yang menonton) dan Pengikut (followers): disimpan terpisah
    const tabPenonton = platform === "tiktok" && e.kind === "viewers";
    const meta0 = k.audMeta[platform];
    const curA = tabPenonton ? k.aud[platform]?.penonton : k.aud[platform];
    const h = simpanAudiens(curA, tabPenonton ? meta0?.penonton : meta0, inc, asOf, jam && day !== undefined ? { day, vals: jam } : null);
    catatan.push(...h.catatan);
    if (h.aud && h.meta) {
      out.aud = tabPenonton ? { penonton: { ...curA, ...h.aud } } : h.aud;
      out.audMeta = tabPenonton ? { ...(meta0 ?? { asOf: "1970-01-01" }), penonton: h.meta } : { ...h.meta, penonton: meta0?.penonton };
      simpan = true;
    }
    bagian.push(`${tabPenonton ? "Penonton" : platform === "tiktok" ? "Pengikut" : "Audiens"} ${nama}: ${h.isi.length ? h.isi.join(", ") : "tidak berubah"}`);
  }

  if (!bagian.length && !catatan.length)
    return { gagal: e.kind === "video" ? "Angka di screenshot video ini tidak terbaca. Screenshot bagian atas halaman analitik videonya." : `Halaman ${nama} terbaca, tapi angkanya tidak terlihat. Scroll sampai angkanya kelihatan, lalu screenshot lagi.` };
  out.status = simpan ? "tersimpan" : "dilewati";
  out.ringkas = bagian.join(" · ") || "Tidak ada data baru";
  return out;
}

/** Rapikan hasil baca (dari server atau dari AI pengguna) ke bentuk Ekstrak, apa pun format angkanya. */
export function rapikan(x0: unknown): Ekstrak {
  const x = (x0 ?? {}) as Record<string, unknown>;
  const v = (x.video ?? {}) as Record<string, unknown>;
  const u = (x.audience ?? {}) as Record<string, unknown>;
  const ac = (x.account ?? {}) as Record<string, unknown>;
  const pr = (x.period ?? {}) as Record<string, unknown>;
  const kind = ["video", "posts", "account", "followers", "viewers"].includes(x.kind as string) ? (x.kind as Ekstrak["kind"]) : "other";
  const nilai = (l: unknown) => (Array.isArray(l) ? l.flatMap((y) => { const o = (y ?? {}) as Record<string, unknown>; const n = num(o.value ?? o.views ?? o.count); const lb = str(o.label ?? o.type ?? o.name); return lb && n !== null ? [{ label: lb, value: n }] : []; }) : []);
  const vid = (o: Record<string, unknown>) => ({
    caption: str(o.caption), postedDate: str(o.postedDate), durationSec: num(o.durationSec), views: num(o.views), likes: num(o.likes),
    comments: num(o.comments), shares: num(o.shares), saves: num(o.saves), reach: num(o.reach), profileVisits: num(o.profileVisits),
    newFollowers: num(o.newFollowers), avgWatchSec: num(o.avgWatchSec), completionPct: num(o.completionPct),
  });
  const ai: Platform | "unknown" = ["tiktok", "instagram", "youtube", "facebook"].includes(x.platform as string) ? (x.platform as Platform) : "unknown";
  const uiTexts = Array.isArray(x.uiTexts) ? x.uiTexts.filter((t): t is string => typeof t === "string") : null;
  // platform dari tulisan khas di layar; tebakan AI hanya dipakai kalau tidak ada tulisan khas (dan wajib dicek pengguna)
  const pb = platformDariTeks(uiTexts);
  return {
    kind,
    platform: pb?.platform ?? ai,
    platformDari: pb ? { bukti: pb.bukti } : { ai },
    uiTexts,
    period: { days: num(pr.days), start: str(pr.start), end: str(pr.end) },
    dateTexts: Array.isArray(x.dateTexts) ? x.dateTexts.filter((t): t is string => typeof t === "string") : null,
    n: num(x.n),
    video: vid(v),
    posts: Array.isArray(x.posts) ? x.posts.map((p) => { const o = vid((p ?? {}) as Record<string, unknown>); return { caption: o.caption, postedDate: o.postedDate, views: o.views, likes: o.likes, comments: o.comments, shares: o.shares, saves: o.saves }; }) : [],
    account: {
      ...(Object.fromEntries((Object.keys(AKUN) as AkunKey[]).map((key) => [key, num(ac[key])])) as Record<AkunKey, Num>),
      viewsByType: nilai(ac.viewsByType), interactionsByType: nilai(ac.interactionsByType), trafficSources: sh(ac.trafficSources), searchQueries: sh(ac.searchQueries),
      rounded: Array.isArray(ac.rounded) ? (ac.rounded as unknown[]).filter((k): k is AkunKey => typeof k === "string" && k in AKUN) : [],
    },
    audience: {
      gender: sh(u.gender), age: sh(u.age), countries: sh(u.countries), cities: sh(u.cities), citiesOf: str(u.citiesOf), newViewersPct: num(u.newViewersPct),
      activeHours: Array.isArray(u.activeHours) ? u.activeHours.map((h) => num(h) ?? 0) : [], activeDay: str(u.activeDay), utcOffset: num(u.utcOffset),
    },
    reason: str(x.reason) ?? "",
  };
}

// angka bisa datang sebagai teks: "12,3%", "1.234", "45 %", "-292", "4,1K"
function num(v: unknown): number | null {
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  let t = v.replace(/[%\s+]/g, "");
  const kali = /(rb|k)$/i.test(t) ? 1e3 : /(jt|m)$/i.test(t) ? 1e6 : 1;
  t = t.replace(/(rb|k|jt|m)$/i, "");
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(t) && kali === 1) t = t.replace(/[.,]/g, "");
  t = t.replace(",", ".");
  return t && isFinite(+t) ? +t * kali : null;
}
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
// persentase audiens: terima [{label,pct}], {label: pct}, ["Jakarta 12,3%"], dan nama kunci lain
function sh(v: unknown): Sh[] {
  const satu = (x: unknown): Sh[] => {
    if (typeof x === "string") {
      const m = x.match(/^(.*?)[\s:=-]+([\d.,]+)\s*%?$/);
      return m && num(m[2]) !== null ? [{ label: m[1].trim(), pct: num(m[2])! }] : [];
    }
    if (!x || typeof x !== "object") return [];
    const o = x as Record<string, unknown>;
    const label = str(o.label) ?? str(o.name) ?? str(o.city) ?? str(o.country) ?? str(o.age) ?? str(o.range) ?? str(o.gender);
    const pct = num(o.pct ?? o.percent ?? o.percentage ?? o.share ?? o.value);
    return label && pct !== null ? [{ label, pct }] : [];
  };
  if (Array.isArray(v)) return v.flatMap(satu);
  if (v && typeof v === "object") return Object.entries(v).flatMap(([k, x]) => (num(x) !== null ? [{ label: k, pct: num(x)! }] : []));
  return [];
}

const ADA_AKUN = (e: Ekstrak) =>
  (Object.keys(AKUN) as AkunKey[]).some((k) => e.account[k] !== null) || e.account.viewsByType.length > 0 || e.account.interactionsByType.length > 0 || !!e.account.trafficSources?.length || !!e.account.searchQueries?.length;
const akunDari = (e: Ekstrak) =>
  Object.fromEntries((Object.keys(AKUN) as AkunKey[]).flatMap((k) => (e.account[k] !== null ? [[k, k === "unfollows" ? Math.abs(e.account[k]!) : e.account[k]!]] : []))) as Partial<Record<AkunKey, number>>;
const tipeDari = (e: Ekstrak) =>
  kunciTipe(Object.fromEntries(e.account.viewsByType.map((x) => [x.label, x.value])), Object.fromEntries(e.account.interactionsByType.map((x) => [x.label, x.value])));

/**
 * Tentukan rentang tiap screenshot dari bukti di layarnya sendiri (tulisan tanggal, pilihan hari, "vs.", sumbu grafik).
 * Screenshot tanpa tanggal hanya ikut rentang lain kalau angkanya sama persis dengan screenshot itu atau data tersimpan.
 * Tidak ada lagi "ikut screenshot sebelumnya": pengguna bisa mencampur 30 dan 60 hari dalam satu kiriman.
 */
export function tentukanPeriode(list: Ekstrak[], tersimpan: Periode[], today: string): Ekstrak[] {
  const out = list.map((e): Ekstrak => {
    if (e.period.dipilih) return e; // rentang dipilih pengguna di layar cek
    if (!ADA_AKUN(e)) return { ...e, period: { days: null, start: null, end: null } };
    const h = dariTeks(e.dateTexts ?? [], today, e.dateTexts === null ? e.period : null);
    return { ...e, period: h.rentang ? { ...h.rentang, bukti: h.bukti, kira: h.kira } : { days: null, start: null, end: null, alasan: h.alasan } };
  });
  // angka kembar: diulang supaya rantai A=B, B=C ikut terbukti. Screenshot yang tanggalnya bertentangan tidak diselamatkan.
  const bisa = out.map((e) => !e.period.start && ADA_AKUN(e) && (e.period.alasan === TANPA_TANGGAL || !!e.period.alasan?.startsWith("Hanya ada label")));
  const gagal: (string | undefined)[] = [];
  for (let ulang = 0; ulang < 3; ulang++) {
    let berubah = false;
    out.forEach((e, i) => {
      if (!bisa[i] || e.period.start) return;
      const pl = e.platform === "unknown" ? "tiktok" : e.platform;
      const batch = out.flatMap((x, j) =>
        j !== i && x.period.start && (x.platform === "unknown" ? "tiktok" : x.platform) === pl
          ? [{ label: `screenshot ${j + 1}`, rentang: { start: x.period.start, end: x.period.end!, days: x.period.days! }, akun: akunDari(x), tipe: tipeDari(x) }]
          : [],
      );
      const h = dariKembar(akunDari(e), tipeDari(e), [...batch, ...sumberTersimpan(tersimpan, pl)], AKUN);
      if (h.rentang) {
        out[i] = { ...e, period: { ...h.rentang, bukti: h.bukti } };
        berubah = true;
      } else gagal[i] = h.alasan;
    });
    if (!berubah) break;
  }
  return out.map((e, i) => (e.period.start || !gagal[i] || e.period.alasan !== TANPA_TANGGAL ? e : { ...e, period: { ...e.period, alasan: gagal[i] } }));
}

/** Ubah balasan AI pengguna (teks berisi JSON) jadi daftar Ekstrak (rentangnya belum ditentukan). */
export function dariTeksAI(teks: string): Ekstrak[] {
  const t = teks.replace(/```(?:json)?/gi, "");
  const a = t.search(/[[{]/);
  const b = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (a < 0 || b <= a) throw new Error("Balasan AI tidak berisi data. Pastikan kamu menempel seluruh balasannya.");
  let j: unknown;
  try {
    j = JSON.parse(t.slice(a, b + 1));
  } catch {
    throw new Error("Balasan AI terpotong atau rusak. Salin ulang seluruh balasannya.");
  }
  const list = (Array.isArray(j) ? j : [j]).map(rapikan);
  // urutkan menurut nomor screenshot kalau AI menuliskannya
  return list.every((e) => e.n !== null) ? [...list].sort((a, b) => a.n! - b.n!) : list;
}
