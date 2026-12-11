// Usulan judul dari apa yang benar-benar dicari orang (saran pencarian Google/YouTube, kueri TikTok).
// Setiap judul berangkat dari pencarian yang BERBEDA, dengan pola yang cocok dengan maksud pencariannya,
// jadi judulnya tidak sekadar satu template yang diganti satu kata.
import type { CiriJudul } from "./strategi";

export interface JudulUsul {
  h: string; // judul
  c: string; // pola (sama dengan nama ciri di analisis judul akunmu)
  dari?: string; // pencarian asalnya
  naik?: boolean; // pola ini terbukti naik di akunmu
}

const kap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const rapi = (s: string) => s.replace(/\s+/g, " ").trim();
const ANGKA = [3, 5, 7];

type Aturan = { re: RegExp; c: string; buat: (q: string, m: RegExpMatchArray, n: number) => string };
const ATURAN: Aturan[] = [
  { re: /^cara\s+(.+)/i, c: "Cara / tips / urutan", buat: (_, m, n) => (n % 2 ? `Cara ${m[1]} tanpa ribet, ${n} langkah` : `${kap(m[1])}: langkah persis yang aku pakai`) },
  { re: /^(kenapa|mengapa|kok)\s+(.+)/i, c: "Pertanyaan", buat: (_, m) => `Kenapa ${m[2]}? Ini jawaban jujurnya` },
  { re: /^(apa itu|apa yang dimaksud|pengertian)\s+(.+)/i, c: "Pertanyaan", buat: (_, m) => `${kap(m[2])} itu apa sih? Dijelaskan dalam 30 detik` },
  { re: /^(.+?)\s+(artinya|adalah|meaning|maksudnya|itu apa)$/i, c: "Pertanyaan", buat: (_, m) => `${kap(m[1])} itu apa sih? Dijelaskan dalam 30 detik` },
  { re: /^(apakah|bisakah|bolehkah)\s+(.+)/i, c: "Pertanyaan", buat: (_, m) => `Apakah ${m[2]}? Aku buktikan sendiri` },
  { re: /(.+)\s+vs\.?\s+(.+)/i, c: "Perbandingan", buat: (_, m) => `${kap(m[1])} vs ${m[2]}: mana yang cocok buatmu?` },
  { re: /\b(harga|berapa|biaya|tarif|fee|gaji|modal|penghasilan|bayaran)\b/i, c: "Hemat / murah", buat: (q) => `Berapa sebenarnya ${q.replace(/^berapa\s+/i, "")}? Ini angka jujurnya` },
  { re: /\b(murah|hemat|gratis|budget|terjangkau)\b/i, c: "Hemat / murah", buat: (q) => `${kap(q)} yang beneran kepake, bukan cuma murah` },
  { re: /\b(terbaik|rekomendasi|bagus|recommended|favorit)\b/i, c: "Ada angka", buat: (q, _m, n) => `${n} ${q.replace(/\b(terbaik|rekomendasi|recommended)\b/i, "").trim()} terbaik yang aku pakai sendiri` },
  { re: /\b(contoh|template|format|ide)\b/i, c: "Cara / tips / urutan", buat: (q) => `${kap(q)} yang bisa langsung kamu tiru` },
  { re: /\b(pemula|newbie|dari nol|awal)\b/i, c: "Cara / tips / urutan", buat: (q) => `${kap(q.replace(/\s*\b(untuk|buat)?\s*(pemula|newbie)\b/i, "").trim())} buat pemula: mulai dari sini` },
  { re: /\btips?\b/i, c: "Ada angka", buat: (q, _m, n) => `${n} ${q.replace(/^tips\s+/i, "tips ")} yang jarang dibahas` },
  { re: /\b(salah|kesalahan|gagal|rugi|bahaya)\b/i, c: "Ada angka", buat: (q, _m, n) => `${n} ${/kesalahan/i.test(q) ? q : `kesalahan soal ${q}`} yang bikin rugi` },
  { re: /\b(20\d\d)\b/, c: "Perbandingan", buat: (q, m) => `${kap(q.replace(m[1], "").trim())}: yang berubah di ${m[1]}` },
  { re: /\b(tiktok|instagram|ig|reels|youtube|shorts|fyp)\b/i, c: "Cerita pribadi", buat: (q) => `${kap(q)}: yang berhasil di akunku` },
];
// kata yang umum dipakai di pencarian; pencarian berisi kata lain yang pendek kemungkinan nama orang/brand
const KATA = new Set(
  ("di ke dari untuk buat yang dan atau dengan tanpa jadi bikin cara apa kenapa gimana berapa mana kapan siapa bisa boleh harus mau ingin lagi baru lama " +
    "murah mahal gratis hemat terbaik bagus jelek mudah gampang cepat simple simpel aesthetic estetik viral fyp trending terbaru 2024 2025 2026 2027 " +
    "pemula profesional pro newbie anak remaja wanita pria cewek cowok ibu mahasiswa pelajar karyawan umkm bisnis jualan online offline " +
    "tiktok instagram ig youtube shorts reels facebook fb twitter x threads shopee tokopedia lazada " +
    "endorse endorsement influencer kol kreator creator konten content brand deal deals rate card fee harga tarif paket kontrak brief media kit invoice " +
    "template contoh format desain design canva excel pdf word ppt aplikasi app hp android iphone laptop kamera mic lighting tripod " +
    "edit editing video foto caption hook judul hashtag script naskah storyline transisi subtitle musik lagu sound " +
    "tips trik tutorial panduan langkah belajar kursus kelas gratisan indonesia lokal luar negeri jakarta " +
    "followers follower views like likes komen komentar share engagement algoritma insight analitik akun profil bio link " +
    "makeup skincare outfit ootd resep masak makanan minuman kopi review unboxing haul vlog daily routine rutinitas " +
    "artinya adalah meaning maksudnya pengertian contohnya fungsi manfaat jenis macam tipe syarat ketentuan aturan " +
    "ai hd 4k capcut inshot alight vn premiere wa whatsapp status story online jadi pakai di hp " +
    "pertama kedua part bagian series vs versus atau sebelum sesudah hasil untung rugi gaji penghasilan uang cuan income").split(" "),
);
const sepertiNama = (q: string, topik: string) => {
  const tp = new Set(topik.split(" "));
  const sisa = q.split(" ").filter((w) => !tp.has(w));
  return sisa.length > 0 && sisa.length <= 2 && sisa.some((w) => !KATA.has(w) && !/^\d+$/.test(w));
};
// pencarian berisi nama orang/brand: pola yang tetap masuk akal
const NAMA: { c: string; buat: (q: string) => string }[] = [
  { c: "Pertanyaan", buat: (q) => `${kap(q)}: kenapa banyak yang cari?` },
  { c: "Cerita pribadi", buat: (q) => `Lagi ramai dicari: ${q}. Ini pendapatku` },
  { c: "Cara / tips / urutan", buat: (q) => `${kap(q)}: yang perlu kamu tahu dulu` },
  { c: "Ada angka", buat: (q) => `3 pelajaran dari ${q}` },
];
// pola umum untuk pencarian yang tidak cocok dengan aturan di atas, bergiliran supaya tiap judul beda
const UMUM: { c: string; buat: (q: string, n: number) => string }[] = [
  { c: "Cerita pribadi", buat: (q) => `${kap(q)}: pengalaman jujurku` },
  { c: "Ada angka", buat: (q, n) => `${n} hal soal ${q} yang baru aku tahu` },
  { c: "Perbandingan", buat: (q) => `${kap(q)}: mitos vs fakta` },
  { c: "Pertanyaan", buat: (q) => `${kap(q)}: kenapa banyak yang salah?` },
  { c: "Cara / tips / urutan", buat: (q) => `${kap(q)} dalam 30 detik` },
  { c: "Seri (part/bagian)", buat: (q) => `${kap(q)} part 1: dari yang paling dasar` },
  { c: "Cerita pribadi", buat: (q) => `Review jujur: ${q}` },
  { c: "Perbandingan", buat: (q) => `${kap(q)}: sebelum vs sesudah` },
];

/** Usulan judul dari daftar pencarian asli. `ciri` = pola judul yang naik/turun di akunmu. */
export function judulDariPencarian(topik: string, pencarian: string[], ciri: CiriJudul[], maks = 12): JudulUsul[] {
  const naik = new Set(ciri.filter((c) => c.lift > 1.05).map((c) => c.nama));
  const lihat = new Set<string>();
  const out: JudulUsul[] = [];
  let u = 0;
  let v = 0;
  const q0 = rapi(topik.toLowerCase());
  const daftar = Array.from(new Set(pencarian.map((s) => rapi(s.toLowerCase())).filter((s) => s && s !== q0 && s.length <= 70)));
  daftar.forEach((q, i) => {
    const n = ANGKA[i % ANGKA.length];
    const a = ATURAN.find((x) => x.re.test(q));
    const usul = a
      ? { h: a.buat(q, q.match(a.re)!, n), c: a.c }
      : sepertiNama(q, q0)
        ? (() => { const x = NAMA[v++ % NAMA.length]; return { h: x.buat(q), c: x.c }; })()
        : (() => { const x = UMUM[u++ % UMUM.length]; return { h: x.buat(q, n), c: x.c }; })();
    const h = rapi(kap(usul.h));
    if (lihat.has(h.toLowerCase())) return;
    lihat.add(h.toLowerCase());
    out.push({ ...usul, h, dari: q, naik: naik.has(usul.c) });
  });
  // tidak ada saran pencarian: pakai pola umum untuk topiknya saja, semua pola berbeda
  if (!out.length) UMUM.forEach((x, i) => out.push({ h: rapi(kap(x.buat(q0, ANGKA[i % 3]))), c: x.c, naik: naik.has(x.c) }));
  // variasi pola: maksimal 3 judul per pola, pola yang naik di akunmu didahulukan
  const per = new Map<string, number>();
  return out
    .sort((x, y) => Number(!!y.naik) - Number(!!x.naik))
    .filter((x) => {
      const k = (per.get(x.c) ?? 0) + 1;
      per.set(x.c, k);
      return k <= 3;
    })
    .slice(0, maks);
}
