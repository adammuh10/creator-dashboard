import type { Post } from "./types";

/** Niche yang sudah dikonfirmasi kreator. Semua tren di Ide & Tren disaring dengan kata kuncinya. */
export interface Niche {
  nama: string;
  kata: string[]; // huruf kecil, mis. ["karier", "gaji", "interview kerja"]
  dicek: string; // tanggal dikonfirmasi
}

/** Hashtag umum yang tidak menjelaskan niche. */
const UMUM = new Set(["fyp", "fypシ", "fypシ゚viral", "foryou", "foryoupage", "fy", "viral", "trending", "tiktok", "instagram", "reels", "reel", "explore", "explorepage", "masukberanda", "berandatiktok", "xyzbca", "capcut", "tanpa hashtag", "trend", "fypage", "foryourpage", "storytime", "indonesia"]);

const bersih = (k: string) => k.toLowerCase().replace(/^#/, "").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();

/** Pilihan cepat untuk kreator baru yang belum punya data. */
export const NICHE_UMUM: { nama: string; kata: string[] }[] = [
  { nama: "Karier & dunia kerja", kata: ["karier", "loker", "gaji", "interview kerja", "cv", "kerja kantoran", "hrd"] },
  { nama: "Beauty & skincare", kata: ["skincare", "makeup", "kulit", "serum", "sunscreen", "jerawat"] },
  { nama: "Kuliner", kata: ["kuliner", "resep", "makanan", "masak", "jajanan", "restoran"] },
  { nama: "Keuangan pribadi", kata: ["keuangan", "investasi", "tabungan", "gaji", "saham", "reksadana"] },
  { nama: "Teknologi & gadget", kata: ["gadget", "hp", "iphone", "android", "laptop", "ai"] },
  { nama: "Fashion", kata: ["fashion", "outfit", "ootd", "hijab", "baju", "sepatu"] },
  { nama: "Parenting & keluarga", kata: ["parenting", "anak", "ibu", "bayi", "mpasi", "keluarga"] },
  { nama: "Edukasi & belajar", kata: ["belajar", "kuliah", "beasiswa", "sekolah", "bahasa inggris", "tips belajar"] },
  { nama: "Kreator & bisnis konten", kata: ["kreator", "konten", "endorse", "rate card", "brand deal", "influencer"] },
  { nama: "Travel", kata: ["travel", "liburan", "wisata", "hotel", "tiket pesawat", "staycation"] },
  { nama: "Gaming", kata: ["game", "gaming", "mobile legends", "esports", "free fire", "valorant"] },
  { nama: "Kesehatan & olahraga", kata: ["kesehatan", "diet", "olahraga", "gym", "lari", "nutrisi"] },
];

export interface Calon {
  kata: string;
  n: number; // jumlah postingan yang memakai
  rata: number; // rata-rata views
}

/** Tebak kata kunci niche dari hashtag postingan; diurutkan dari yang paling sering dipakai. */
export function calonNiche(posts: Post[]): Calon[] {
  const m = new Map<string, number[]>();
  for (const p of posts) {
    const tags = [p.topic, ...(p.title.match(/#[\p{L}\p{N}_]+/gu) ?? [])].filter(Boolean) as string[];
    for (const t of new Set(tags.flatMap((x) => x.split("&")).map(bersih))) {
      if (t.length < 3 || UMUM.has(t)) continue;
      m.set(t, [...(m.get(t) ?? []), p.views]);
    }
  }
  return [...m.entries()]
    .map(([kata, v]) => ({ kata, n: v.length, rata: v.reduce((a, b) => a + b, 0) / v.length }))
    .filter((c) => c.n >= 2)
    .sort((a, b) => b.n - a.n || b.rata - a.rata)
    .slice(0, 12);
}

export const rapikanKata = (l: string[]) => Array.from(new Set(l.map(bersih).filter((k) => k.length >= 2))).slice(0, 12);

/** Apakah teks (judul tren/berita) masuk niche? Kata tunggal harus utuh, frasa cukup muncul. */
export function masukNiche(teks: string, kata: string[]): boolean {
  const t = ` ${bersih(teks)} `;
  return kata.some((k) => k && t.includes(` ${k} `));
}
