import { addDays, TODAY } from "./cuan";
import type { Format, Platform } from "./types";

/** Tahap tugas (stage 0..3). stage 4 = sudah terbit. */
export const STAGES = ["Rencana", "Rekam", "Edit", "Terbit"] as const;
/** Kolom papan: tiap tahap + kolom "sudah terbit". Warna dari token tema. */
export const KOLOM = [
  { nama: "Ide & rencana", warna: "var(--c4)" },
  { nama: "Rekam", warna: "var(--c3)" },
  { nama: "Edit", warna: "var(--c2)" },
  { nama: "Siap unggah", warna: "var(--hero)" },
  { nama: "Sudah terbit", warna: "var(--c1)" },
] as const;

export type Prioritas = "rendah" | "sedang" | "tinggi";
export interface Cek {
  id: string;
  teks: string;
  ok: boolean;
}
export interface Konten {
  id: string;
  title: string;
  platform: Platform;
  date: string; // tanggal terbit YYYY-MM-DD
  stage: number; // 0..3, 4 = sudah terbit
  brand?: string;
  format?: Format;
  jam?: string; // jam unggah "19:00"
  pilar?: string; // pilar konten / topik / seri
  prioritas?: Prioritas;
  hook?: string; // 3 detik pertama
  deskripsi?: string; // ide / alur
  naskah?: string; // naskah atau caption
  referensi?: string; // tautan inspirasi
  sampul?: string; // gambar kecil (data URL terkompres)
  checklist?: Cek[];
  catatan?: string;
}

/** Tanggal jatuh tempo tahap: mundur dari tanggal terbit. */
export const OFFSET = [-3, -2, -1, 0];

/** Checklist awal per format, bisa diubah di form. */
export function checklistAwal(format?: Format): Cek[] {
  const t =
    format === "Carousel" || format === "Foto"
      ? ["Riset & poin utama", "Desain slide", "Tulis caption + CTA", "Cek ejaan", "Jadwalkan"]
      : format === "Video panjang"
        ? ["Riset & kerangka", "Tulis naskah", "Rekam", "Edit + subtitle", "Thumbnail", "Judul & deskripsi SEO", "Jadwalkan"]
        : ["Tulis hook 3 detik", "Siapkan properti/lokasi", "Rekam", "Edit + subtitle", "Tulis caption + hashtag", "Jadwalkan"];
  return t.map((teks, i) => ({ id: `c${i}`, teks, ok: false }));
}
const cek = (format: Format, n: number) => checklistAwal(format).map((c, i) => ({ ...c, ok: i < n }));

/** Data contoh untuk akun demo, tanggalnya relatif ke hari ini supaya selalu terlihat aktif. */
const d = (n: number) => addDays(TODAY, n);
export const KONTEN: Konten[] = [
  { id: "k1", title: "Cara bikin rate card part 4", platform: "tiktok", date: d(1), stage: 2, format: "Video", jam: "19:00", pilar: "Seri rate card", prioritas: "tinggi", hook: "Rate card pertamaku cuma 1 halaman, ini isinya", deskripsi: "Lanjutan seri: bagian syarat & ketentuan. Tunjukkan contoh 8 poin.", naskah: "Part 4: syarat yang wajib ada di rate card 📄 #ratecard #kontenkreator", checklist: cek("Video", 4), catatan: "Rekam layar dashboard rate card." },
  { id: "k2", title: "Reels Kreasi Studio", platform: "instagram", date: d(4), stage: 1, brand: "Kreasi Studio", format: "Reels", jam: "12:00", pilar: "Kerja sama", prioritas: "tinggi", hook: "Edit 1 video cuma 10 menit pakai template ini", deskripsi: "Brief Kreasi Studio: 30–45 detik, tunjukkan 3 template, CTA kode diskon.", checklist: cek("Reels", 2), referensi: "https://www.instagram.com/" },
  { id: "k3", title: "Setup ngonten di kamar kos", platform: "instagram", date: d(-1), stage: 1, format: "Carousel", jam: "18:00", pilar: "Gear & setup", prioritas: "sedang", hook: "Modal 300 ribu, kamar kos jadi studio", checklist: cek("Carousel", 1) },
  { id: "k4", title: "3 email pitching yang dibalas brand", platform: "tiktok", date: d(1), stage: 0, format: "Video", jam: "20:00", pilar: "Brand deal BTS", prioritas: "sedang", hook: "Email ini dibalas 4 dari 5 brand", checklist: cek("Video", 0) },
  { id: "k5", title: "Carousel Meja Kreator", platform: "instagram", date: d(7), stage: 0, brand: "Meja Kreator", format: "Carousel", pilar: "Kerja sama", prioritas: "tinggi", deskripsi: "6 slide sebelum-sesudah meja kerja, logo di slide terakhir.", checklist: cek("Carousel", 0) },
  { id: "k6", title: "Berapa penghasilan kreator 10rb followers?", platform: "tiktok", date: d(6), stage: 0, format: "Video", pilar: "Rate card & nego", prioritas: "sedang", checklist: cek("Video", 1) },
  { id: "k7", title: "Nego fee tanpa canggung", platform: "tiktok", date: d(0), stage: 3, format: "Video", jam: "19:00", pilar: "Rate card & nego", prioritas: "sedang", hook: "Brand nawar fee-mu? Jawab pakai kalimat ini", checklist: cek("Video", 5) },
  { id: "k8", title: "Day in my life: hari syuting brand", platform: "instagram", date: d(13), stage: 0, format: "Reels", pilar: "Day in my life", prioritas: "rendah", checklist: cek("Reels", 0) },
  { id: "k9", title: "Hook 3 detik biar ditonton habis", platform: "tiktok", date: d(-2), stage: 4, format: "Video", pilar: "Tips pemula", prioritas: "sedang", checklist: cek("Video", 6) },
  { id: "k10", title: "Ngonten sambil kerja di kafe", platform: "tiktok", date: d(-4), stage: 4, format: "Video", pilar: "Day in my life", prioritas: "rendah", checklist: cek("Video", 6) },
];
