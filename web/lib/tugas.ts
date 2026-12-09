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
  { id: "k1", title: "Hair oil part 7", platform: "tiktok", date: d(1), stage: 2, format: "Video", jam: "19:00", pilar: "Seri hair oil", prioritas: "tinggi", hook: "Rambutku rontok 200 helai sehari, sampai aku coba ini…", deskripsi: "Lanjutan seri. Tunjukkan hasil minggu ke-7, bandingkan foto minggu 1.", naskah: "Minggu ke-7 pakai hair oil ini. Geser buat lihat bedanya 👀 #hairoil #rambutrontok", checklist: cek("Video", 4), catatan: "Pakai lighting jendela, jam 3 sore." },
  { id: "k2", title: "Reels GlowLab", platform: "instagram", date: d(4), stage: 1, brand: "GlowLab", format: "Reels", jam: "12:00", pilar: "Skincare", prioritas: "tinggi", hook: "Serum 50 ribu yang bikin aku berhenti pakai foundation", deskripsi: "Brief GlowLab: 30–45 detik, sebut 3 manfaat, CTA kode diskon.", checklist: cek("Reels", 2), referensi: "https://www.instagram.com/" },
  { id: "k3", title: "OOTD hujan", platform: "instagram", date: d(2), stage: 1, format: "Carousel", jam: "18:00", pilar: "OOTD", prioritas: "sedang", hook: "5 outfit anti basah buat musim hujan", checklist: cek("Carousel", 1) },
  { id: "k4", title: "Rambut rontok setelah begadang", platform: "tiktok", date: d(3), stage: 0, format: "Video", jam: "20:00", pilar: "Seri hair oil", prioritas: "sedang", hook: "Begadang 3 malam, ini yang terjadi sama rambutku", checklist: cek("Video", 0) },
  { id: "k5", title: "Carousel Rumah Rapi", platform: "instagram", date: d(7), stage: 0, brand: "Rumah Rapi", format: "Carousel", pilar: "Kerja sama", prioritas: "tinggi", deskripsi: "6 slide sebelum-sesudah, logo di slide terakhir.", checklist: cek("Carousel", 0) },
  { id: "k6", title: "Skincare malam 5 menit", platform: "youtube", date: d(6), stage: 0, format: "Video panjang", pilar: "Skincare", prioritas: "rendah", checklist: cek("Video panjang", 1) },
  { id: "k7", title: "Review sampo viral (2)", platform: "tiktok", date: d(0), stage: 3, format: "Video", jam: "19:00", pilar: "Review jujur", prioritas: "sedang", hook: "Sampo yang viral ini ternyata…", checklist: cek("Video", 5) },
  { id: "k8", title: "Vlog belanja bulanan", platform: "youtube", date: d(13), stage: 0, format: "Video panjang", pilar: "Keseharian", prioritas: "rendah", checklist: cek("Video panjang", 0) },
  { id: "k9", title: "Hair oil vs serum", platform: "tiktok", date: d(-2), stage: 4, format: "Video", pilar: "Seri hair oil", prioritas: "sedang", checklist: cek("Video", 6) },
  { id: "k10", title: "Morning routine kos", platform: "tiktok", date: d(-4), stage: 4, format: "Video", pilar: "Keseharian", prioritas: "rendah", checklist: cek("Video", 6) },
];
