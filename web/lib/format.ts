import { uang } from "./uang";
import { angkaFmt, bahasaAktif } from "./lokal";
const nf = { format: (n: number) => angkaFmt().format(n) };
const nf1 = { format: (n: number) => angkaFmt({ maximumFractionDigits: 1 }).format(n) };
/** Akhiran angka singkat: "rb"/"jt" (Indonesia), "K"/"M" (English), "K"/"J" (Melayu). */
const akhiran = (juta: boolean) => (bahasaAktif() === "en" ? (juta ? "M" : "K") : bahasaAktif() === "ms" ? (juta ? "J" : "K") : juta ? " jt" : " rb");

export const num = (n: number) => nf.format(Math.round(n));

/** Seperti aplikasinya menulis angka yang disingkat: 11,2 rb · 1,3 jt (di bawah seribu ditulis penuh). */
export function singkat(n: number) {
  const a = Math.abs(n);
  if (a >= 1e6) return `${nf1.format(n / 1e6)}${akhiran(true)}`;
  if (a >= 1e3) return `${nf1.format(n / 1e3)}${akhiran(false)}`;
  return nf.format(Math.round(n));
}

export function compact(n: number) {
  const a = Math.abs(n);
  if (a >= 1e6) return `${nf1.format(n / 1e6)}${akhiran(true)}`;
  if (a >= 1e4) return `${nf1.format(n / 1e3)}${akhiran(false)}`;
  return nf.format(Math.round(n));
}

export const pct = (x: number, digits = 1) =>
  `${angkaFmt({ maximumFractionDigits: digits }).format(x * 100)}%`;

/** Persen tanpa desimal, kecuali di bawah 1% (supaya tidak tampil "0%"). */
/** Persen seperti ditulis aplikasinya: "55%" atau "41,4%" (satu desimal hanya kalau memang ada). */
export const pctSmart = (x: number) => pct(x, Number.isInteger(Math.round(x * 1000) / 10) ? 0 : 1);

/** Angka bulat "enak" di atas v, untuk batas sumbu. */
export function niceCeil(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  return (steps.find((s) => v / p <= s) ?? 10) * p;
}

/** Nominal uang dalam mata uang pilihan pengguna (disimpan tetap rupiah). */
export const rupiah = (n: number) => uang(n);

export function duration(sec: number) {
  if (sec < 60) return `${Math.round(sec)} dtk`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return s ? `${m} mnt ${s} dtk` : `${m} mnt`;
}

export function delta(cur: number, prev: number) {
  if (!prev) return 0;
  return (cur - prev) / Math.abs(prev);
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
export const HARI_PANJANG = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export const shortDate = (d: Date) => `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}`;
/** Tanggal pendek, tambah tahun kalau bukan tahun ini. */
export const dateY = (d: Date) => (d.getUTCFullYear() === new Date().getFullYear() ? shortDate(d) : `${shortDate(d)} ${d.getUTCFullYear()}`);

/** Angka bertanda: +1,2 rb atau −39 (untuk followers bersih). */
export const plus = (n: number) => (n < 0 ? `−${compact(-n)}` : `+${compact(n)}`);
export const plusNum = (n: number) => (n < 0 ? `−${num(-n)}` : `+${num(n)}`);
