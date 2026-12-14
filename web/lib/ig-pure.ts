// Fungsi Instagram tanpa akses jaringan: dipakai server (sinkron sekaligus) dan browser (sinkron per bagian).
export type Num = Record<string, number>;
export interface TotalPart { m: Num; follow: Num; viewsFollow: Num; viewsType: Num; interType: Num }
export interface TotalIG extends TotalPart { days: number; start: string; end: string }
export const POTONG = [7, 14, 30, 60, 90] as const;
export type Potong = (typeof POTONG)[number];
/** Rentang tiap potongan, dalam hari ke belakang dari hari ini: [dari, sampai]. Maksimal 30 hari per permintaan Instagram. */
export const RENTANG: Record<Potong, [number, number]> = { 7: [7, 0], 14: [14, 0], 30: [30, 0], 60: [60, 30], 90: [90, 60] };

/** Tanggal lokal pengguna. tz = getTimezoneOffset() browser (WIB = -420). */
export function kalender(tz: number) {
  const DAY = 86400_000;
  const today = new Date(Date.now() - tz * 60_000).toISOString().slice(0, 10);
  const geser = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
  /** tengah malam lokal, detik unix */
  const mid = (iso: string) => Math.floor((Date.parse(iso + "T00:00:00Z") + tz * 60_000) / 1000);
  return { today, geser, mid };
}
export type Kalender = ReturnType<typeof kalender>;

/** Metrik yang boleh dijumlah antar rentang (akun yang dijangkau/berinteraksi itu unik, jadi tidak boleh dijumlah). */
const BISA_DIJUMLAH = ["views", "total_interactions", "likes", "comments", "shares", "saves", "replies", "reposts", "profile_views", "profile_links_taps"];
const isi = (t: TotalPart) => Object.keys(t.m).length > 0 || Object.keys(t.follow).length > 0;
const jumlah = (xs: Num[], keys?: string[]) => {
  const out: Num = {};
  for (const x of xs) for (const [k, v] of Object.entries(x)) if (!keys || keys.includes(k)) out[k] = (out[k] ?? 0) + v;
  return out;
};

/**
 * Instagram hanya memberi maksimal 30 hari per permintaan. 60 dan 90 hari = beberapa potongan 30 hari yang dijumlah,
 * hanya untuk angka yang memang bisa dijumlah, dan hanya kalau SEMUA potongan ada (kalau tidak, rentang itu dilewati).
 */
export function gabungTotal(k: Kalender, t: Record<Potong, TotalPart>): TotalIG[] {
  const end = k.geser(k.today, -1);
  const out: TotalIG[] = [];
  for (const days of [7, 14, 30] as const) if (isi(t[days])) out.push({ days, start: k.geser(k.today, -days), end, ...t[days] });
  const gabung = (days: number, ts: TotalPart[]) => {
    if (!ts.every((x) => Object.keys(x.m).length)) return;
    out.push({
      days,
      start: k.geser(k.today, -days),
      end,
      m: jumlah(ts.map((x) => x.m), BISA_DIJUMLAH),
      // follow/unfollow dan pecahan per jenis hanya kalau ada di semua potongan
      follow: ts.every((x) => Object.keys(x.follow).length) ? jumlah(ts.map((x) => x.follow)) : {},
      viewsFollow: ts.every((x) => Object.keys(x.viewsFollow).length) ? jumlah(ts.map((x) => x.viewsFollow)) : {},
      viewsType: ts.every((x) => Object.keys(x.viewsType).length) ? jumlah(ts.map((x) => x.viewsType)) : {},
      interType: ts.every((x) => Object.keys(x.interType).length) ? jumlah(ts.map((x) => x.interType)) : {},
    });
  };
  gabung(60, [t[30], t[60]]);
  gabung(90, [t[30], t[60], t[90]]);
  return out;
}
