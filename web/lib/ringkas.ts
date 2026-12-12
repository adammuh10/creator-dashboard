// Satu sumber angka untuk setiap periode (7/14/28/30/60/90/365 hari) per platform.
// Ringkasan dan tabel "Data per periode" di Impor memakai fungsi yang sama, jadi angkanya selalu sama.
// Urutan sumber tiap angka:
//  1. angka akun untuk rentang yang sama persis (diisi sendiri, atau dari screenshot Insight / TikTok Studio)
//  2. angka per hari yang lengkap untuk SEMUA hari di rentang itu (file ekspor / koneksi akun)
//  3. turunan yang pasti: interaksi = jumlah interaksi per jenis konten, atau suka + komentar + bagikan (+ simpan)
// Angka total TIDAK pernah disebar ke hari atau ditebak dari rentang lain.
import { DS, dateOf, type Metrik } from "./dataset";
import { AKUMULASI, rentangPendek, selisihHari, tambahHari, type AkunKey, type Periode } from "./periode";
import type { Platform, PlatformFilter } from "./types";
import { num, singkat } from "./format";

export type Asal = "manual" | "sinkron" | "screenshot" | "harian" | "turunan";
export interface Nilai { v: number; asal: Asal; start: string; end: string; ket?: string; /** di aplikasinya hanya ditulis singkat (11,2 rb) */ bulat?: boolean; /** Gabungan: platform yang ikut dijumlah */ ikut?: Platform[] }
export type Angka = Partial<Record<AkunKey, Nilai>>;
export interface Jendela { start: string; end: string; days: number }

/** Pilihan periode seperti di aplikasinya masing-masing. */
export const PERIODE_PLATFORM: Record<"tiktok" | "instagram" | "all", number[]> = {
  tiktok: [7, 28, 60, 365],
  // seperti pilihan di Insight Instagram
  instagram: [7, 14, 30, 60, 90],
  // Gabungan: hanya rentang yang ada di kedua aplikasi, supaya angkanya tidak dicampur dari rentang berbeda
  all: [7, 60],
};
export const periodeUntuk = (f: PlatformFilter) => PERIODE_PLATFORM[f === "tiktok" || f === "instagram" ? f : "all"];
export const labelHari = (n: number) => (n === 365 ? "1 tahun" : n === 730 ? "2 tahun" : `${n} hari`);

const iso = (day: number) => dateOf(day).toISOString().slice(0, 10);
const D = 864e5;
export type JendelaHari = Jendela & { s: number; e: number };

/** Rentang `days` hari yang berakhir di hari ke-`e` (indeks hari dataset). */
const rentangDari = (e: number, days: number): JendelaHari => ({ s: e - days + 1, e, start: iso(e - days + 1), end: iso(e), days });

/** Rentang periode: berakhir di tanggal data terakhir (offset 1 = rentang sebelumnya). */
export function jendela(days: number, offset = 0): JendelaHari {
  return rentangDari(DS.days - 1 - offset * days, days);
}
/** Rentang sebelumnya dengan panjang sama, tepat sebelum `w`. */
export const sebelumnya = (w: JendelaHari): JendelaHari => rentangDari(w.s - 1, w.days);
const kemarin = () => new Date(Date.now() - D).toLocaleDateString("sv-SE");

/**
 * "N hari terakhir" untuk satu platform = N hari yang berakhir di data TERBARU platform itu:
 * 1. tanggal akhir angka akun N hari (screenshot / isian sendiri), kalau ada;
 * 2. kalau tidak, hari terakhir yang punya views per hari (mis. file TikTok yang diekspor 3 Des berisi sampai 1 Des);
 * 3. kalau tidak, kemarin (seperti Insight dan TikTok Studio), atau tanggal data terakhir kalau lebih awal.
 * Jadi angka tidak pernah kosong hanya karena data terbaru belum diimpor; rentangnya selalu ditulis.
 */
export function jendelaPlatform(platform: Platform, days: number, list: Periode[]): JendelaHari {
  const akhirDS = DS.days - 1;
  const p = list.filter((x) => x.platform === platform && x.days === days).sort((a, b) => b.end.localeCompare(a.end))[0];
  if (p) return rentangDari(akhirDS - selisihHari(iso(akhirDS), p.end), days); // tanggal pengguna/screenshot menang
  const sb = DS.sumber?.[platform]?.views;
  if (sb?.jenis === "harian" && sb.hari.size) return rentangDari(Math.min(akhirDS, Math.max(...sb.hari)), days);
  return rentangDari(Math.min(akhirDS, akhirDS - selisihHari(iso(akhirDS), kemarin())), days);
}

/** Angka akun yang rentangnya sama: jumlah hari sama, tanggal akhir sama atau selisih sehari. */
export function periodeCocok(list: Periode[], platform: Platform, w: Jendela) {
  return list
    .filter((p) => p.platform === platform && p.days === w.days && Math.abs(selisihHari(w.end, p.end)) <= 1)
    .sort((a, b) => b.end.localeCompare(a.end) || Object.keys(b.akun).length - Object.keys(a.akun).length)[0];
}

const HARIAN: Partial<Record<AkunKey, { m: Metrik; get: (d: (typeof DS.daily)[number]) => number }>> = {
  views: { m: "views", get: (d) => d.views },
  interactions: { m: "interactions", get: (d) => d.interactions },
  profileVisits: { m: "profileVisits", get: (d) => d.profileVisits },
  netFollowers: { m: "net", get: (d) => d.follows - d.unfollows },
  // followers baru per hari bisa ada tanpa unfollow (Instagram)
  follows: { m: "follows", get: (d) => d.follows },
  unfollows: { m: "net", get: (d) => d.unfollows },
};

/** Semua angka satu platform untuk satu rentang. */
export function angkaPlatform(platform: Platform, list: Periode[], w: JendelaHari): Angka {
  const out: Angka = {};
  const p = periodeCocok(list, platform, w);
  if (p)
    for (const [k, v] of Object.entries(p.akun) as [AkunKey, number][])
      if (k !== "followers") out[k] = { v, asal: p.manual?.includes(k) ? "manual" : p.sinkron?.includes(k) ? "sinkron" : "screenshot", start: p.start, end: p.end, ...(p.bulat?.includes(k) && !p.manual?.includes(k) ? { bulat: true } : {}) };
  // angka per hari: hanya kalau SEMUA hari di rentang ada datanya
  for (const [k, h] of Object.entries(HARIAN) as [AkunKey, NonNullable<(typeof HARIAN)[AkunKey]>][]) {
    if (out[k]) continue;
    const sb = DS.sumber?.[platform]?.[h.m];
    // follow/unfollow yang sebenarnya selisih followers per hari: hanya angka bersihnya yang benar
    const net = DS.sumber?.[platform]?.net;
    if ((k === "follows" || k === "unfollows") && net?.jenis === "harian" && net.bersih) continue;
    const lengkap = !DS.sumber ? DS.daily.some((d) => d.platform === platform) : sb?.jenis === "harian" && Array.from({ length: w.days }, (_, i) => w.s + i).every((d) => sb.hari.has(d));
    if (!lengkap) continue;
    const v = DS.daily.filter((d) => d.platform === platform && d.day >= w.s && d.day <= w.e).reduce((a, d) => a + h.get(d), 0);
    out[k] = { v, asal: "harian", start: w.start, end: w.end };
  }
  // suka, komentar, bagikan (+ simpan) per hari dari file ekspor (Overview TikTok): juga hanya kalau SEMUA hari ada angkanya
  if (DS.sumber) {
    const baris = DS.daily.filter((d) => d.platform === platform && d.day >= w.s && d.day <= w.e);
    const rincian: ("likes" | "comments" | "shares" | "saves")[] = platform === "instagram" ? ["likes", "comments", "shares", "saves"] : ["likes", "comments", "shares"];
    for (const k of rincian)
      if (!out[k] && baris.length === w.days && baris.every((d) => d[k] !== undefined))
        out[k] = { v: baris.reduce((a, d) => a + d[k]!, 0), asal: "harian", start: w.start, end: w.end };
  }
  // turunan yang pasti
  if (!out.interactions && p?.interactionsByType && Object.keys(p.interactionsByType).length)
    out.interactions = { v: Object.values(p.interactionsByType).reduce((a, b) => a + b, 0), asal: "turunan", start: p.start, end: p.end, ket: "jumlah interaksi per jenis konten", ...(Object.values(p.interactionsByType).some((x) => x >= 1000) ? { bulat: true } : {}) };
  const bagian: AkunKey[] = platform === "instagram" ? ["likes", "comments", "shares", "saves"] : ["likes", "comments", "shares"];
  if (!out.interactions && bagian.every((k) => out[k] && out[k]!.start === out.likes!.start))
    out.interactions = { v: bagian.reduce((a, k) => a + out[k]!.v, 0), asal: "turunan", start: out.likes!.start, end: out.likes!.end, ...(bagian.some((k) => out[k]!.bulat) ? { bulat: true } : {}), ket: bagian.map((k) => ({ likes: "suka", comments: "komentar", shares: "bagikan", saves: "simpan" })[k as "likes"]).join(" + ") };
  if (!out.netFollowers && out.follows && out.unfollows && out.follows.start === out.unfollows.start)
    out.netFollowers = { v: out.follows.v - out.unfollows.v, asal: "turunan", start: out.follows.start, end: out.follows.end, ket: "follow − unfollow", ...(out.follows.bulat || out.unfollows.bulat ? { bulat: true } : {}) };
  return out;
}

/** Rentang sebelumnya: rentang yang sama persis, atau (kalau ada angka 2× lebih panjang dengan tanggal akhir sama) selisihnya. */
export function angkaSebelum(platform: Platform, list: Periode[], w: JendelaHari, kini: Angka): Angka {
  const days = w.days;
  const out = angkaPlatform(platform, list, sebelumnya(w));
  for (const [k, n] of Object.entries(kini) as [AkunKey, Nilai][]) {
    if (out[k] || !(AKUMULASI.includes(k) || k === "netFollowers")) continue;
    const panjang = list.find((p) => p.platform === platform && p.days === days * 2 && p.end === n.end && p.akun[k] !== undefined);
    // angka singkat (11,2 rb) tidak boleh dikurangkan: hasilnya terlihat pasti padahal tidak
    if (panjang && !n.bulat && !panjang.bulat?.includes(k)) out[k] = { v: panjang.akun[k]! - n.v, asal: "turunan", start: panjang.start, end: tambahHari(n.start, -1), ket: `${days * 2} hari dikurangi ${days} hari terakhir` };
  }
  return out;
}

/** Gabungan TikTok + Instagram: dijumlah hanya dari platform yang punya angkanya, dan selalu disebut platform mana saja. */
export function angkaGabungan(per: Partial<Record<Platform, Angka>>): Angka {
  const out: Angka = {};
  const ps = Object.keys(per) as Platform[];
  const keys = new Set(ps.flatMap((p) => Object.keys(per[p]!) as AkunKey[]));
  for (const k of keys) {
    const ada = ps.filter((p) => per[p]![k]);
    const xs = ada.map((p) => per[p]![k]!);
    const nama = (p: Platform) => (p === "tiktok" ? "TikTok" : p === "instagram" ? "Instagram" : "YouTube");
    const beda = new Set(xs.map((x) => x.start + x.end)).size > 1;
    out[k] = {
      v: xs.reduce((a, x) => a + x.v, 0),
      asal: xs.every((x) => x.asal === "harian") ? "harian" : "turunan",
      start: xs.map((x) => x.start).sort()[0],
      end: xs.map((x) => x.end).sort().at(-1)!,
      ket: ada.length < ps.length ? `hanya ${ada.map(nama).join(", ")}` : beda ? ada.map((p, i) => `${nama(p)} ${rentangPendek(xs[i])}`).join(" + ") : undefined,
      ikut: ada,
    };
  }
  return out;
}

/** Engagement = interaksi ÷ views, hanya kalau keduanya dari rentang yang sama. */
export const engagementDari = (a: Angka) => (a.interactions && a.views?.v && a.interactions.start === a.views.start && a.interactions.end === a.views.end ? a.interactions.v / a.views.v : undefined);

/** Simpan angka yang diisi pengguna untuk satu rentang (menimpa angka screenshot di rentang itu). */
export function isiManual(list: Periode[], platform: Platform, w: Jendela, key: AkunKey, v: number | null): Periode[] {
  const ada = periodeCocok(list, platform, w);
  const today = new Date().toLocaleDateString("sv-SE");
  if (ada) {
    const akun = { ...ada.akun };
    if (v === null) delete akun[key];
    else akun[key] = v;
    const manual = v === null ? (ada.manual ?? []).filter((k) => k !== key) : [...new Set([...(ada.manual ?? []), key])];
    const bulat = (ada.bulat ?? []).filter((k) => k !== key);
    return list.map((p) => (p.id === ada.id ? { ...p, akun, manual, bulat: bulat.length ? bulat : undefined, savedAt: today } : p)).filter((p) => Object.keys(p.akun).length || p.viewsByType || p.interactionsByType);
  }
  if (v === null) return list;
  // rentang baru: pakai tanggal kolom apa adanya (bisa diubah pengguna)
  const end = w.end;
  const start = tambahHari(end, 1 - w.days);
  return [...list, { id: `${platform}|${start}|${end}`, platform, start, end, days: w.days, savedAt: today, akun: { [key]: v }, manual: [key] }];
}

/** Pengguna menentukan tanggal akhir kolom sendiri (mis. sesuai screenshot). */
export function aturAkhir(list: Periode[], platform: Platform, w: Jendela, end: string): Periode[] {
  const start = tambahHari(end, 1 - w.days);
  const ada = periodeCocok(list, platform, w);
  const today = new Date().toLocaleDateString("sv-SE");
  const lain = list.filter((p) => p !== ada && !(p.platform === platform && p.days === w.days && p.end === end));
  const baru: Periode = ada ? { ...ada, id: `${platform}|${start}|${end}`, start, end, savedAt: today } : { id: `${platform}|${start}|${end}`, platform, start, end, days: w.days, savedAt: today, akun: {} };
  return [...lain, baru];
}

/** Tulis angka seperti di aplikasinya: singkat kalau di sana singkat, lengkap kalau di sana lengkap. */
export const tulisNilai = (n: Nilai) => (n.bulat ? singkat(n.v) : num(n.v));

export const ASAL_LABEL: Record<Asal, string> = { manual: "diisi sendiri", sinkron: "dari akun terhubung", screenshot: "dari screenshot", harian: "dari data per hari", turunan: "dihitung" };

/**
 * Periode "Semua": tiap angka diambil dari sumber yang mencakup hari PALING BANYAK, dan rentangnya selalu ditulis:
 * angka akun terpanjang (screenshot / sinkron / isian), atau jumlah SEMUA angka per hari yang tersimpan.
 * "Semua" memang berarti semua data yang ada, jadi hari tanpa angka tidak membuat kotaknya kosong.
 */
export function angkaSemua(platform: Platform, list: Periode[]): Angka {
  const out: Angka = {};
  const cakup: Partial<Record<AkunKey, number>> = {};
  for (const p of list.filter((x) => x.platform === platform))
    for (const [k, v] of Object.entries(p.akun) as [AkunKey, number][]) {
      if (k === "followers" || (cakup[k] ?? 0) > p.days) continue;
      cakup[k] = p.days;
      out[k] = { v, asal: p.manual?.includes(k) ? "manual" : p.sinkron?.includes(k) ? "sinkron" : "screenshot", start: p.start, end: p.end, ...(p.bulat?.includes(k) && !p.manual?.includes(k) ? { bulat: true } : {}) };
    }
  for (const [k, h] of Object.entries(HARIAN) as [AkunKey, NonNullable<(typeof HARIAN)[AkunKey]>][]) {
    const sb = DS.sumber?.[platform]?.[h.m];
    const net = DS.sumber?.[platform]?.net;
    if ((k === "follows" || k === "unfollows") && net?.jenis === "harian" && net.bersih) continue;
    if (sb?.jenis !== "harian" || !sb.hari.size || sb.hari.size <= (cakup[k] ?? 0)) continue;
    const hs = [...sb.hari];
    const s = Math.min(...hs), e = Math.max(...hs);
    const v = DS.daily.filter((d) => d.platform === platform && sb.hari.has(d.day)).reduce((a, d) => a + h.get(d), 0);
    out[k] = { v, asal: "harian", start: iso(s), end: iso(e), ...(sb.hari.size < e - s + 1 ? { ket: `data ${sb.hari.size} dari ${e - s + 1} hari` } : {}) };
  }
  return out;
}
