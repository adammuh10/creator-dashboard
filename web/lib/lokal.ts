// Bahasa aktif untuk format angka dan tanggal di luar komponen (fungsi lib dipanggil saat render).
// Diatur BahasaProvider sebelum halaman dirender ulang. Rupiah tetap ditulis gaya Indonesia.
export type KodeBahasa = "id" | "en" | "ms";
let aktif: KodeBahasa = "id";
export const aturLokal = (b: KodeBahasa) => {
  aktif = b;
};
export const bahasaAktif = () => aktif;
/** Locale Intl untuk angka dan tanggal: 1.234 (id) · 1,234 (en/ms). */
export const lokal = () => (aktif === "en" ? "en-GB" : aktif === "ms" ? "ms-MY" : "id-ID");

const cacheNf = new Map<string, Intl.NumberFormat>();
/** Intl.NumberFormat sesuai bahasa aktif, disimpan supaya tidak dibuat ulang tiap angka. */
export function angkaFmt(opsi?: Intl.NumberFormatOptions) {
  const k = lokal() + JSON.stringify(opsi ?? {});
  let f = cacheNf.get(k);
  if (!f) cacheNf.set(k, (f = new Intl.NumberFormat(lokal(), opsi)));
  return f;
}

/** Baca angka yang diketik pengguna: "12.345" / "1,2" (id) atau "12,345" / "1.2" (en). */
export function bacaAngkaKetik(s: string) {
  const t = s.trim().replace(/−/g, "-").replace(/\s/g, "");
  if (!/^-?[\d.,]+$/.test(t)) return NaN;
  const n = aktif === "id" ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t.replace(/,/g, ""));
  return n;
}

/** Tanda desimal bahasa aktif: "," (Indonesia) atau "." (English/Melayu). */
export const koma = () => (aktif === "id" ? "," : ".");
