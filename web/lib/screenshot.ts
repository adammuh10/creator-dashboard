"use client";
// Baca screenshot insight (TikTok Studio, dll.) lewat /api/screenshot, lalu
// cocokkan hasilnya ke data yang sudah ada di dashboard.
import type { AudPart, ImpPost } from "./importer";
import { supabase } from "./supabase";
import type { Platform } from "./types";

export type Ekstrak = {
  kind: "video" | "followers" | "viewers" | "other";
  platform: Platform | "unknown";
  video: {
    caption: string | null; postedDate: string | null; durationSec: number | null; views: number | null; likes: number | null;
    comments: number | null; shares: number | null; saves: number | null; reach: number | null; profileVisits: number | null;
    newFollowers: number | null; avgWatchSec: number | null; completionPct: number | null;
  };
  audience: { gender: Sh[]; age: Sh[]; countries: Sh[]; cities: Sh[]; newViewersPct: number | null; activeHours: number[] };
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
async function kecilkan(f: File): Promise<{ data: string; mediaType: "image/jpeg" }> {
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
  return j as Ekstrak;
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
  ["saves", "simpan"], ["reach", "jangkauan"], ["profileVisits", "kunjungan profil"], ["newFollowers", "followers baru"],
  ["avgWatchSec", "durasi tonton"], ["completionPct", "ditonton habis"], ["views", "views"], ["likes", "suka"],
];
// Persentase dari layar dipakai apa adanya (kota/negara teratas totalnya < 100%); dinormalkan hanya kalau totalnya aneh.
const pctShares = (x: Sh[], age = false) => {
  const sum = x.reduce((a, b) => a + b.pct, 0);
  const t = sum > 0 && sum <= 1.05 ? 1 : sum > 1.05 && sum <= 105 ? 100 : sum || 1;
  return x.filter((s) => s.label && s.pct > 0).map((s) => ({ label: age ? s.label.replace(/\s*-\s*/, "–") : s.label.trim(), pct: s.pct / t }));
};

export type Terapan = { platform: Platform; post?: ImpPost; aud?: AudPart; ringkas: string } | { gagal: string };

/** Ubah hasil baca menjadi perubahan data. Tidak mengubah apa pun sendiri. */
export function terapkan(e: Ekstrak, posts: ImpPost[]): Terapan {
  if (e.kind === "other") return { gagal: `Bukan halaman analitik yang dikenali${e.reason ? `: ${e.reason}` : ""}.` };
  const platform: Platform = e.platform === "unknown" ? "tiktok" : e.platform;
  const nama = platform === "tiktok" ? "TikTok" : platform[0].toUpperCase() + platform.slice(1);

  if (e.kind === "video") {
    const p = cocokkan(e.video, posts.filter((x) => x.platform === platform));
    if (!p) return { gagal: `Video ${nama} ini${e.video.caption ? ` ("${e.video.caption.slice(0, 40)}")` : ""} belum ada di dashboard. Hubungkan akun atau impor daftar konten dulu, lalu upload lagi.` };
    const v = e.video;
    const ok = (x: number | null) => (x !== null && Number.isFinite(x) && x >= 0 ? x : undefined);
    const patch: Partial<ImpPost> = {
      views: ok(v.views), likes: ok(v.likes), comments: ok(v.comments), shares: ok(v.shares), saves: ok(v.saves),
      reach: ok(v.reach), profileVisits: ok(v.profileVisits), newFollowers: ok(v.newFollowers), avgWatchSec: ok(v.avgWatchSec),
      completion: ok(v.completionPct) !== undefined ? v.completionPct! / 100 : undefined, durationSec: ok(v.durationSec),
    };
    const isi = LABEL_VIDEO.filter(([k]) => ok(v[k] as number | null) !== undefined).map(([, l]) => l);
    if (!isi.length) return { gagal: `Angka di screenshot video ini tidak terbaca. Screenshot bagian atas halaman analitik videonya.` };
    return { platform, post: { ...p, ...Object.fromEntries(Object.entries(patch).filter(([, x]) => x !== undefined)) } as ImpPost, ringkas: `Video "${p.title.slice(0, 36)}" (${p.date}): ${isi.slice(0, 5).join(", ")}` };
  }

  const a = e.audience;
  const aud: AudPart = {};
  const isi: string[] = [];
  if (a.gender.length) {
    const g = (l: string) => (/^(pria|laki|male|men|man|cowo|m$)/i.test(l.trim()) ? "Laki-laki" : /^(wanita|perempuan|female|women|woman|cewe|f$|w$)/i.test(l.trim()) ? "Perempuan" : "Lainnya");
    aud.gender = pctShares(a.gender.map((x) => ({ ...x, label: g(x.label) })));
    isi.push("gender");
  }
  if (a.age.length) { aud.age = pctShares(a.age, true); isi.push("umur"); }
  if (a.countries.length) { aud.countries = pctShares(a.countries); isi.push("negara"); }
  if (a.cities.length) { aud.cities = pctShares(a.cities); isi.push("kota"); }
  if (a.activeHours.length === 24) {
    const m = Math.max(...a.activeHours) || 1;
    const row = a.activeHours.map((x) => Math.max(0, Math.min(1, x / m)));
    aud.active = Array.from({ length: 7 }, () => [...row]);
    isi.push("jam aktif");
  }
  if (a.newViewersPct !== null && a.newViewersPct >= 0 && a.newViewersPct <= 100) { aud.newViewers = a.newViewersPct / 100; isi.push("penonton baru"); }
  if (!isi.length) return { gagal: `Halaman ${e.kind === "followers" ? "Pengikut" : "Penonton"} terbaca, tapi angkanya tidak terlihat. Scroll sampai grafiknya kelihatan, lalu screenshot lagi.` };
  return { platform, aud, ringkas: `${e.kind === "followers" ? "Pengikut" : "Penonton"} ${nama}: ${isi.join(", ")}` };
}

/** Ubah balasan AI pengguna (teks berisi JSON) jadi daftar Ekstrak. */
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
  const list = (Array.isArray(j) ? j : [j]) as Record<string, unknown>[];
  // angka bisa datang sebagai teks: "12,3%", "1.234", "45 %"
  const num = (v: unknown): number | null => {
    if (typeof v === "number") return isFinite(v) ? v : null;
    if (typeof v !== "string") return null;
    let t = v.replace(/[%\s]/g, "");
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    t = t.replace(",", ".");
    return t && isFinite(+t) ? +t : null;
  };
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  // persentase audiens: terima [{label,pct}], {label: pct}, ["Jakarta 12,3%"], dan nama kunci lain
  const sh = (v: unknown): Sh[] => {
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
  };
  // jam aktif: 24 nilai, atau lebih sedikit (mis. Instagram per 3 jam = 8 nilai) lalu direntangkan ke 24 jam
  const jam = (v: unknown): number[] => {
    if (!Array.isArray(v)) return [];
    const x = v.map((h) => num(h) ?? 0);
    if (x.length === 24) return x;
    if (x.length >= 4 && x.length < 24 && 24 % x.length === 0) return Array.from({ length: 24 }, (_, i) => x[Math.floor(i / (24 / x.length))]);
    return [];
  };
  return list.map((x) => {
    const v = (x.video ?? {}) as Record<string, unknown>;
    const u = (x.audience ?? {}) as Record<string, unknown>;
    const kind = ["video", "followers", "viewers"].includes(x.kind as string) ? (x.kind as Ekstrak["kind"]) : "other";
    return {
      kind,
      platform: ["tiktok", "instagram", "youtube", "facebook"].includes(x.platform as string) ? (x.platform as Platform) : "unknown",
      video: {
        caption: str(v.caption), postedDate: str(v.postedDate), durationSec: num(v.durationSec), views: num(v.views), likes: num(v.likes),
        comments: num(v.comments), shares: num(v.shares), saves: num(v.saves), reach: num(v.reach), profileVisits: num(v.profileVisits),
        newFollowers: num(v.newFollowers), avgWatchSec: num(v.avgWatchSec), completionPct: num(v.completionPct),
      },
      audience: {
        gender: sh(u.gender), age: sh(u.age), countries: sh(u.countries), cities: sh(u.cities), newViewersPct: num(u.newViewersPct),
        activeHours: jam(u.activeHours),
      },
      reason: str(x.reason) ?? "",
    };
  });
}
