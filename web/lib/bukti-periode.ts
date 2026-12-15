// Menentukan rentang tanggal sebuah screenshot dari BUKTI yang terlihat di layar, bukan dari tebakan.
// Bukti: tulisan rentang ("10 Nov – 9 Des"), pilihan hari ("60 days"), pembanding ("vs. Oct 10"),
// label sumbu grafik, dan angka yang sama persis dengan screenshot lain atau data tersimpan.
// Kalau buktinya tidak cukup atau saling bertentangan, rentangnya dianggap tidak diketahui.
import { labelPeriode, selisihHari, tambahHari, type AkunKey, type Periode } from "./periode";
import type { Platform } from "./types";
import { lokal } from "./lokal";

export type Rentang = { start: string; end: string; days: number };
export type HasilBukti = { rentang: Rentang | null; bukti: string[]; kira?: string; alasan?: string };

const BULAN: [RegExp, number][] = [
  [/^jan/i, 1], [/^fe[bp]/i, 2], [/^mar/i, 3], [/^apr/i, 4], [/^(may|mei)/i, 5], [/^jun/i, 6],
  [/^jul/i, 7], [/^(aug|agu|agt|ags)/i, 8], [/^sep/i, 9], [/^(oct|okt)/i, 10], [/^nov/i, 11], [/^(dec|des)/i, 12],
];
const bulan = (s: string) => (s.length >= 3 ? BULAN.find(([r]) => r.test(s))?.[1] : undefined);
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const sah = (y: number, m: number, d: number) => d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Tanggal tanpa tahun = tanggal terbaru yang tidak melewati `batas`. */
function tahunkan(m: number, d: number, batas: string) {
  let y = Number(batas.slice(0, 4));
  while (y > 2000 && (!sah(y, m, d) || iso(y, m, d) > batas)) y--;
  return iso(y, m, d);
}

type Tgl = { m: number; d: number; y?: number; idx: number };
/** Semua tanggal di satu teks, urut sesuai posisinya. */
function tanggalDi(t: string): Tgl[] {
  const out: Tgl[] = [];
  for (const x of t.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) out.push({ y: +x[1], m: +x[2], d: +x[3], idx: x.index! });
  for (const x of t.matchAll(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?!\d)(?:,?\s+(\d{4}))?/g)) {
    const m = bulan(x[1]);
    if (m) out.push({ m, d: +x[2], y: x[3] ? +x[3] : undefined, idx: x.index! });
  }
  for (const x of t.matchAll(/\b(\d{1,2})\s+([A-Za-z]{3,9})\.?(?:\s+(\d{4}))?/g)) {
    const m = bulan(x[2]);
    if (m && !out.some((o) => Math.abs(o.idx - x.index!) < 3)) out.push({ m, d: +x[1], y: x[3] ? +x[3] : undefined, idx: x.index! });
  }
  return out.filter((o) => o.d >= 1 && o.d <= 31).sort((a, b) => a.idx - b.idx);
}
const jadi = (o: Tgl, batas: string) => (o.y && sah(o.y, o.m, o.d) ? iso(o.y, o.m, o.d) : tahunkan(o.m, o.d, batas));

const STANDAR = [7, 14, 28, 30, 60, 90, 180, 365, 730];
export const TANPA_TANGGAL = "Tidak ada tulisan tanggal atau jumlah hari di screenshot ini.";

/**
 * Rentang dari teks tanggal yang disalin AI apa adanya.
 * `cadangan` = rentang yang ditulis AI sendiri; hanya jumlah harinya yang dipakai, dan hanya kalau tidak ada teks sama sekali.
 */
export function dariTeks(teks: string[], today: string, cadangan?: { days: number | null } | null): HasilBukti {
  const kemarin = tambahHari(today, -1);
  const bukti: string[] = [];
  let range: { start: string; end: string; t: string } | null = null;
  let vs: { d: string; t: string } | null = null;
  let hari: { n: number; t: string } | null = null;
  const sumbu: string[] = [];
  for (const t0 of teks) {
    const t = t0.trim();
    if (!t) continue;
    const tg = tanggalDi(t);
    const nHari = t.match(/(\d{1,3})\s*(?:-?\s*)(days?|hari|d\b)/i);
    if (nHari && !hari) hari = { n: +nHari[1], t };
    if (/\b(vs\.?|versus|dibanding(?:kan)?|compared)\b/i.test(t) && tg.length) {
      vs = { d: jadi(tg[tg.length - 1], today), t };
      continue;
    }
    if (tg.length >= 2 && /[–—\-~]|s\/d|sampai|hingga|\bto\b/i.test(t)) {
      const end = jadi(tg[tg.length - 1], today);
      let start = jadi(tg[0], end);
      if (start > end) start = tahunkan(tg[0].m, tg[0].d, tambahHari(end, -1));
      if (!range) range = { start, end, t };
      continue;
    }
    for (const o of tg) sumbu.push(jadi(o, today));
  }
  if (!hari && !range && !vs && !sumbu.length && cadangan?.days) hari = { n: cadangan.days, t: `${cadangan.days} hari (dibaca AI)` };
  const sMin = sumbu.length ? sumbu.reduce((a, b) => (a < b ? a : b)) : null;
  const sMax = sumbu.length ? sumbu.reduce((a, b) => (a > b ? a : b)) : null;
  const q = (t: string) => `“${t}”`;
  const tidak = (alasan: string): HasilBukti => ({ rentang: null, bukti, alasan });
  const jadiRentang = (start: string, end: string): Rentang => ({ start, end, days: selisihHari(end, start) + 1 });

  // 1. Tulisan rentang lengkap: paling kuat
  if (range) {
    const r = jadiRentang(range.start, range.end);
    bukti.push(q(range.t));
    if (hari && Math.abs(hari.n - r.days) > 1) return tidak(`Tulisan ${q(hari.t)} tidak cocok dengan tanggal ${q(range.t)} (${r.days} hari).`);
    if (vs && Math.abs(selisihHari(r.start, vs.d) - 1) > 1) return tidak(`Pembanding ${q(vs.t)} tidak cocok dengan tanggal ${q(range.t)}.`);
    if (hari) bukti.push(q(hari.t));
    return { rentang: r, bukti };
  }
  // sumbu grafik harus muat di dalam rentang
  const muat = (r: Rentang) => !sMin || (sMin >= tambahHari(r.start, -1) && sMax! <= tambahHari(r.end, 1));
  const pendek = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString(lokal(), { day: "numeric", month: "short", timeZone: "UTC" });
  const tandaSumbu = () => sMin && bukti.push(`sumbu grafik ${sMin === sMax ? pendek(sMin) : `${pendek(sMin)} … ${pendek(sMax!)}`}`);

  // 2. Pembanding "vs. 10 Okt": rentang mulai sehari setelahnya
  if (vs) {
    const start = tambahHari(vs.d, 1);
    bukti.push(q(vs.t));
    if (hari) {
      const r = jadiRentang(start, tambahHari(start, hari.n - 1));
      if (r.end > today) return tidak(`${q(vs.t)} dan ${q(hari.t)} menghasilkan tanggal di masa depan.`);
      if (!muat(r)) return tidak(`Sumbu grafik tidak muat di rentang ${labelPeriode(r)}.`);
      bukti.push(q(hari.t));
      tandaSumbu();
      return { rentang: r, bukti };
    }
    // jumlah hari tidak terlihat: cari pilihan standar yang cocok dengan sumbu grafik / berakhir kemarin
    const calon = STANDAR.map((n) => jadiRentang(start, tambahHari(start, n - 1))).filter(
      (r) => r.end <= today && muat(r) && (sMax ? selisihHari(r.end, sMax) <= 7 : r.end === kemarin || r.end === today),
    );
    if (calon.length === 1) {
      tandaSumbu();
      return { rentang: calon[0], bukti, kira: sMax ? undefined : "tanggal akhirnya tidak terlihat, dianggap kemarin" };
    }
    return tidak(calon.length ? `${q(vs.t)} cocok dengan lebih dari satu pilihan (${calon.map((r) => `${r.days} hari`).join(" atau ")}).` : `Tanggal akhir dari ${q(vs.t)} tidak bisa dipastikan.`);
  }

  // 3. Hanya jumlah hari: tanggal akhir dianggap kemarin (cara Instagram & TikTok menghitung)
  if (hari) {
    if (sMin && selisihHari(sMax!, sMin) + 1 > hari.n + 1) return tidak(`Tulisan ${q(hari.t)}, tapi sumbu grafiknya mencakup ${selisihHari(sMax!, sMin) + 1} hari.`);
    const r = jadiRentang(tambahHari(kemarin, 1 - hari.n), kemarin);
    if (!muat(r)) return tidak(`Sumbu grafik (${sMin} … ${sMax}) tidak sampai kemarin. Screenshot lama? Screenshot bagian atas yang ada tanggalnya.`);
    bukti.push(q(hari.t));
    tandaSumbu();
    return { rentang: r, bukti, kira: "tanggal akhirnya tidak terlihat, dianggap kemarin" };
  }
  return tidak(sumbu.length ? "Hanya ada label grafik, tidak cukup untuk memastikan rentangnya." : TANPA_TANGGAL);
}

/* ---------- Angka kembar ---------- */
type Sumber = { label: string; rentang: Rentang; akun: Partial<Record<AkunKey, number>>; tipe: Record<string, number> };
// total followers sama di semua rentang (angka hari ini), jadi tidak bisa jadi bukti
const BUKAN_BUKTI: AkunKey[] = ["followers"];

/** Cari rentang lewat angka yang sama persis dengan screenshot lain atau data tersimpan. */
export function dariKembar(
  akun: Partial<Record<AkunKey, number>>,
  tipe: Record<string, number>,
  sumber: Sumber[],
  nama: Record<AkunKey, string>,
): HasilBukti {
  const cocok: { s: Sumber; sama: string[] }[] = [];
  for (const s of sumber) {
    const sama: string[] = [];
    let beda = 0;
    for (const [k, v] of Object.entries(akun) as [AkunKey, number][]) {
      if (BUKAN_BUKTI.includes(k) || s.akun[k] === undefined) continue;
      if (s.akun[k] === v) { if (Math.abs(v) >= 10 || (k === "netFollowers" && v !== 0)) sama.push(`${nama[k]} ${v.toLocaleString(lokal())}`); }
      else beda++;
    }
    for (const [l, v] of Object.entries(tipe)) {
      if (s.tipe[l] === undefined) continue;
      if (s.tipe[l] === v) { if (v >= 10) sama.push(`${l} ${v.toLocaleString(lokal())}`); }
      else beda++;
    }
    if (sama.length && !beda) cocok.push({ s, sama });
  }
  const beragam = new Set(cocok.map((c) => `${c.s.rentang.start}|${c.s.rentang.end}`));
  if (!cocok.length) return { rentang: null, bukti: [], alasan: "Tidak ada tulisan tanggal di screenshot ini, dan angkanya tidak sama dengan screenshot lain atau data tersimpan." };
  if (beragam.size > 1) return { rentang: null, bukti: [], alasan: "Angkanya sama dengan dua rentang berbeda, jadi tidak bisa dipastikan." };
  const c = cocok[0];
  return { rentang: c.s.rentang, bukti: [`angka sama dengan ${c.s.label}: ${c.sama.slice(0, 2).join(", ")}`] };
}

export const sumberTersimpan = (list: Periode[], platform: Platform): Sumber[] =>
  list
    .filter((p) => p.platform === platform)
    .map((p) => ({ label: `data ${p.days} hari yang tersimpan`, rentang: { start: p.start, end: p.end, days: p.days }, akun: p.akun, tipe: kunciTipe(p.viewsByType, p.interactionsByType) }));

/** Gabungkan angka per jenis konten jadi satu peta: "views Reels", "interaksi Reels". */
export const kunciTipe = (v?: Record<string, number>, i?: Record<string, number>) => ({
  ...Object.fromEntries(Object.entries(v ?? {}).map(([l, x]) => [`views ${l}`, x])),
  ...Object.fromEntries(Object.entries(i ?? {}).map(([l, x]) => [`interaksi ${l}`, x])),
});
