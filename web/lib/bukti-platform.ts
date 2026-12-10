// Platform screenshot ditentukan dari tulisan di layar (judul, tab, judul bagian) yang disalin AI apa adanya,
// bukan dari tebakan AI. Kalau tidak ada tulisan khas, platform dianggap belum pasti dan pengguna yang memilih.
import type { Platform } from "./types";

type Ciri = { re: RegExp; bobot: number; label: string };

// Tab bar TikTok Studio: Ikhtisar · Konten · Penonton · Pengikut · LIVE (Instagram tidak punya tab LIVE di insight).
const TAB_TT = [/^(ikhtisar|overview)$/, /^(konten|content)$/, /^(penonton|viewers)$/, /^(pengikut|followers)$/, /^live$/];

const TIKTOK: Ciri[] = [
  { re: /tiktok/, bobot: 5, label: "tulisan TikTok" },
  { re: /kreator yang juga|creators? your (viewers|followers) also/, bobot: 4, label: "Kreator yang juga ditonton" },
  { re: /penonton (baru|yang kembali)|(new|returning) viewers/, bobot: 3, label: "Penonton baru/kembali" },
  { re: /wawasan penonton|viewer insights/, bobot: 2, label: "Wawasan penonton" },
  { re: /^favorit(es)?$/, bobot: 2, label: "Favorit" },
  { re: /^(untuk anda|for you)$|sumber lalu lintas|traffic source/, bobot: 2, label: "sumber Untuk Anda" },
];

const INSTAGRAM: Ciri[] = [
  { re: /instagram/, bobot: 5, label: "tulisan Instagram" },
  { re: /akun yang (dijangkau|berinteraksi)|accounts (reached|engaged)/, bobot: 4, label: "Akun yang dijangkau" },
  { re: /dasbor profesional|professional dashboard/, bobot: 4, label: "Dasbor profesional" },
  { re: /ketukan tautan|link taps?/, bobot: 3, label: "Ketukan tautan" },
  { re: /\breels?\b/, bobot: 2, label: "Reels" },
  { re: /jenis konten|content type/, bobot: 2, label: "Berdasarkan jenis konten" },
  { re: /pengikut dan bukan pengikut|followers and non-?followers/, bobot: 2, label: "Pengikut dan bukan pengikut" },
  { re: /kota teratas|top cities/, bobot: 2, label: "Kota teratas" },
  { re: /negara teratas|top countries/, bobot: 2, label: "Negara teratas" },
  { re: /rentang usia|age range/, bobot: 2, label: "Rentang usia" },
  { re: /lokasi teratas|top locations/, bobot: 1, label: "Lokasi teratas" },
];

export type BuktiPlatform = { platform: Platform; bukti: string[] };

/** Platform yang terbukti dari tulisan di layar, atau null kalau tidak ada tulisan khas / ciri saling bertentangan. */
export function platformDariTeks(teks: string[] | null | undefined): BuktiPlatform | null {
  const t = (teks ?? []).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!t.length) return null;
  const skor = (ciri: Ciri[]) => {
    const kena = ciri.filter((c) => t.some((x) => c.re.test(x)));
    return { s: kena.reduce((a, c) => a + c.bobot, 0), bukti: kena.map((c) => c.label) };
  };
  const tt = skor(TIKTOK);
  const tab = TAB_TT.filter((re) => t.some((x) => re.test(x))).length;
  // tab LIVE + minimal dua tab lain = tab bar TikTok Studio
  if (tab >= 3 && t.some((x) => x === "live")) {
    tt.s += 5;
    tt.bukti.unshift("tab Ikhtisar · Konten · Penonton · Pengikut · LIVE");
  }
  const ig = skor(INSTAGRAM);
  if (tt.s >= 3 && ig.s * 2 < tt.s) return { platform: "tiktok", bukti: tt.bukti };
  if (ig.s >= 3 && tt.s * 2 < ig.s) return { platform: "instagram", bukti: ig.bukti };
  return null;
}
