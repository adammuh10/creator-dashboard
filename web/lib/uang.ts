import { angkaFmt, bahasaAktif } from "./lokal";
// Mata uang tampilan. Semua nominal tetap DISIMPAN dalam rupiah; yang berubah hanya cara
// menampilkan dan mengisinya, memakai kurs terbaru. Jadi Rp10 juta tidak berubah jadi $10 juta,
// melainkan tampil senilai kurs hari itu (sekitar $540 saat 1 USD = Rp18.400).

export type MataUang = "IDR" | "USD" | "MYR";
export const MATA_UANG: { v: MataUang; label: string; simbol: string; ket: string }[] = [
  { v: "IDR", label: "Rupiah", simbol: "Rp", ket: "Rp1.200.000" },
  { v: "USD", label: "Dolar AS", simbol: "$", ket: "$75.50" },
  { v: "MYR", label: "Ringgit Malaysia", simbol: "RM", ket: "RM340.00" },
];
/** Cadangan kalau kurs belum termuat (rupiah per 1 unit). */
export const KURS_CADANGAN: Record<Exclude<MataUang, "IDR">, number> = { USD: 18400, MYR: 4400 };
export type Kurs = { tanggal: string; sumber: string; idrPer: Record<Exclude<MataUang, "IDR">, number> };

let aktif: { kode: MataUang; perUnit: number } = { kode: "IDR", perUnit: 1 };
export function aturMataUang(kode: MataUang, kurs?: Kurs | null) {
  const perUnit = kode === "IDR" ? 1 : kurs?.idrPer[kode] || KURS_CADANGAN[kode];
  aktif = { kode, perUnit };
}
export const mataUangAktif = () => aktif.kode;
export const simbolAktif = () => MATA_UANG.find((m) => m.v === aktif.kode)!.simbol;

const fmt = {
  IDR: new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  MYR: new Intl.NumberFormat("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};
const isian = {
  USD: new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }),
  MYR: new Intl.NumberFormat("en-MY", { maximumFractionDigits: 2 }),
};
const satuDesimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const idr1 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/** Rupiah → angka dalam mata uang aktif. */
export const keMataUang = (idr: number) => idr / aktif.perUnit;
/** Angka dalam mata uang aktif → rupiah (disimpan bulat). */
export const keRupiah = (v: number) => Math.round(v * aktif.perUnit);

/** Nominal lengkap dengan simbol: Rp1.200.000 · $73.62 · RM328.77 */
export function uang(idr: number) {
  if (aktif.kode === "IDR") return `Rp${fmt.IDR.format(Math.round(idr))}`;
  const v = keMataUang(idr);
  return `${v < 0 ? "-" : ""}${simbolAktif()}${fmt[aktif.kode].format(Math.abs(v))}`;
}
/** Angka saja tanpa simbol (kolom tabel invoice). */
export function uangAngka(idr: number) {
  return aktif.kode === "IDR" ? fmt.IDR.format(Math.round(idr)) : fmt[aktif.kode].format(keMataUang(idr));
}
/** Versi pendek untuk chip dan grafik: 1,2 jt · $1.2k · RM340 */
export function uangSingkat(idr: number) {
  if (aktif.kode === "IDR") {
    const a = Math.abs(idr);
    const en = bahasaAktif() !== "id";
    if (a >= 1e6) return en ? `${angkaFmt({ maximumFractionDigits: 1 }).format(idr / 1e6)}M` : `${idr1.format(idr / 1e6)} jt`;
    if (a >= 1e4) return en ? `${angkaFmt({ maximumFractionDigits: 1 }).format(idr / 1e3)}K` : `${idr1.format(idr / 1e3)} rb`;
    return fmt.IDR.format(Math.round(idr));
  }
  const v = keMataUang(idr);
  const a = Math.abs(v);
  const s = simbolAktif();
  if (a >= 1e6) return `${s}${satuDesimal.format(v / 1e6)}M`;
  if (a >= 1e4) return `${s}${satuDesimal.format(v / 1e3)}k`;
  return `${s}${isian[aktif.kode].format(Math.round(v))}`;
}
/** Teks untuk kolom isian. */
export function uangIsian(idr: number) {
  if (!idr) return "";
  return aktif.kode === "IDR" ? fmt.IDR.format(Math.round(idr)) : isian[aktif.kode].format(keMataUang(idr));
}
/** Baca isian pengguna → rupiah. Rupiah: hanya angka. Dolar/ringgit: titik = desimal, koma = ribuan. */
export function bacaIsian(teks: string) {
  if (aktif.kode === "IDR") return Number(teks.replace(/\D/g, "")) || 0;
  const v = parseFloat(teks.replace(/,/g, "").replace(/[^\d.]/g, ""));
  return Number.isFinite(v) ? keRupiah(v) : 0;
}
/** Rapikan teks saat diketik (izinkan satu titik desimal dan 2 angka di belakangnya). */
export function rapikanIsian(teks: string) {
  if (aktif.kode === "IDR") {
    const d = teks.replace(/\D/g, "");
    return d ? fmt.IDR.format(Number(d)) : "";
  }
  const bersih = teks.replace(/[^\d.]/g, "");
  const [bulat, ...sisa] = bersih.split(".");
  const b = bulat ? isian[aktif.kode].format(Number(bulat)) : sisa.length ? "0" : "";
  return sisa.length ? `${b}.${sisa.join("").slice(0, 2)}` : b;
}
/** Nama mata uang untuk kalimat terbilang. */
export const namaTerbilang = () => ({ IDR: "rupiah", USD: "dolar AS", MYR: "ringgit Malaysia" })[aktif.kode];
