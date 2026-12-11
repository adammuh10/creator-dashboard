import { addDays, TODAY, type Deal, type StatusKonten } from "./cuan";
import { dateOf } from "./dataset";
import type { Format, Platform, Post } from "./types";

/**
 * Alur kerja konten. Konten harian cukup 4 langkah; konten endorse mengikuti alur kerja sama
 * dengan brand, termasuk langkah "kirim ke brand" yang menunggu balasan (kolom Followup brand).
 * `off` = jatuh tempo langkah, dihitung mundur/maju dari tanggal posting.
 */
export type Alur = "daily" | "endorse";
export interface Langkah {
  id: string;
  nama: string;
  off: number;
  /** setelah dikerjakan, kartu pindah ke Followup brand dengan keterangan ini */
  tunggu?: string;
  /** label tombol selesai, mis. "Terkirim ✓" */
  aksi?: string;
  /** langkah tujuan kalau brand minta revisi */
  revisi?: string;
}
export const ALUR: Record<Alur, Langkah[]> = {
  daily: [
    { id: "rencana", nama: "Rencana & naskah", off: -3 },
    { id: "rekam", nama: "Rekam", off: -2 },
    { id: "edit", nama: "Edit", off: -1 },
    { id: "posting", nama: "Posting", off: 0, aksi: "Posting ✓" },
  ],
  endorse: [
    { id: "ratecard", nama: "Kirim rate card", off: -14, tunggu: "Tunggu brand setuju rate", aksi: "Terkirim ✓", revisi: "ratecard" },
    { id: "invoice", nama: "Buat & kirim invoice", off: -12, aksi: "Terkirim ✓" },
    { id: "storyline", nama: "Tulis storyline", off: -10 },
    { id: "kirim-sl", nama: "Kirim storyline ke brand", off: -9, tunggu: "Tunggu approval storyline", aksi: "Terkirim ✓", revisi: "storyline" },
    { id: "take", nama: "Take konten", off: -6 },
    { id: "draft", nama: "Edit draft video", off: -4 },
    { id: "kirim-draft", nama: "Kirim draft ke brand", off: -3, tunggu: "Tunggu approval draft", aksi: "Terkirim ✓", revisi: "draft" },
    { id: "posting", nama: "Posting video", off: 0, aksi: "Posting ✓" },
    { id: "lunas", nama: "Follow up pelunasan", off: 3, tunggu: "Tunggu pelunasan", aksi: "Ditagih ✓" },
    { id: "insight", nama: "Kirim insight ke brand", off: 7, aksi: "Terkirim ✓" },
  ],
};

/** Kolom papan: berdasarkan kapan dikerjakan, plus kolom menunggu balasan brand. */
export type KolomId = "hari" | "besok" | "nanti" | "fu" | "beres";
export const KOLOM: { id: KolomId; nama: string; warna: string; kosong: string }[] = [
  { id: "hari", nama: "Hari ini", warna: "#e5484d", kosong: "Tidak ada tugas hari ini" },
  { id: "besok", nama: "Besok", warna: "#f76b15", kosong: "Belum ada untuk besok" },
  { id: "nanti", nama: "Nanti", warna: "#3e7bfa", kosong: "Kosong" },
  { id: "fu", nama: "Followup brand", warna: "#f5b100", kosong: "Tidak ada yang menunggu brand" },
  { id: "beres", nama: "Beres", warna: "#30a46c", kosong: "Belum ada yang beres" },
];

export type Prioritas = "rendah" | "sedang" | "tinggi";
export interface Cek {
  id: string;
  teks: string;
  ok: boolean;
  tgl?: string; // tenggat item ini, YYYY-MM-DD
}
export interface CatatanFu {
  id: string;
  tgl: string; // YYYY-MM-DD
  teks: string;
  auto?: boolean; // dicatat otomatis oleh app (aktivitas), bukan komentar pengguna
}
/** Di mana konten tayang: kosong = akun sendiri di satu platform. */
export type Tayang = "mirror" | "owning";
export const TAYANG: { v: Tayang | "sendiri"; l: string; ket: string }[] = [
  { v: "sendiri", l: "Akun sendiri", ket: "Diunggah di satu platform." },
  { v: "mirror", l: "Mirroring", ket: "Video yang sama diunggah di TikTok dan Instagram." },
  { v: "owning", l: "Owning", ket: "Konten diserahkan ke brand dan diunggah di akun brand." },
];
export interface Konten {
  id: string;
  title: string;
  platform: Platform;
  date: string; // tanggal posting YYYY-MM-DD
  stage: number; // indeks langkah di ALUR; = panjang alur berarti beres
  alur?: Alur; // kosong = daily
  menunggu?: boolean; // sudah dikirim ke brand, menunggu balasan
  sejak?: string; // mulai menunggu
  tenggat?: string; // jatuh tempo langkah ini kalau digeser manual
  revisi?: boolean; // brand minta revisi di putaran ini
  fu?: CatatanFu[]; // catatan follow up
  link?: string; // tautan postingan setelah terbit
  dealId?: string; // kerja sama di menu Cuan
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
  tayang?: Tayang;
  akun?: string; // akun yang mengunggah, mis. @tipscareer
  docs?: string; // link Google Docs storyline
  link2?: string; // link postingan Instagram untuk konten mirroring
  asal?: string; // dari mana tugas ini dibuat, mis. "Bank ide · Tren" atau "Cuan"
}

/** Platform tempat konten tayang. Mirroring = TikTok dan Instagram. */
export const platformsOf = (k: Konten): Platform[] => (k.tayang === "mirror" ? ["tiktok", "instagram"] : [k.platform]);
/** Label singkat platform/format untuk kartu dan tabel, mis. "Reels", "TikTok", "Mirroring". */
export function labelTayang(k: Konten): string {
  if (k.tayang === "mirror") return "Mirroring";
  if (k.tayang === "owning") return "Owning";
  if (k.platform === "instagram") return k.format === "Foto" ? "Foto IG" : (k.format ?? "Reels");
  if (k.platform === "tiktok") return k.format === "Carousel" || k.format === "Foto" ? `${k.format} TikTok` : "TikTok";
  return k.format ?? k.platform;
}

export const alurOf = (k: Konten) => ALUR[k.alur ?? "daily"];
export const beres = (k: Konten) => k.stage >= alurOf(k).length;
export const langkahOf = (k: Konten): Langkah | undefined => alurOf(k)[k.stage];
export const idxLangkah = (alur: Alur, id: string) => ALUR[alur].findIndex((l) => l.id === id);
/** Jatuh tempo langkah yang sedang dikerjakan. */
export const dueOf = (k: Konten) => k.tenggat ?? addDays(k.date, langkahOf(k)?.off ?? 0);
const selisih = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export const telatHari = (k: Konten) => (beres(k) || k.menunggu ? 0 : Math.max(0, selisih(dueOf(k), TODAY)));
export const lamaMenunggu = (k: Konten) => (k.menunggu && k.sejak ? Math.max(0, selisih(k.sejak, TODAY)) : 0);

export function kolomOf(k: Konten): KolomId {
  if (beres(k)) return "beres";
  if (k.menunggu) return "fu";
  const d = dueOf(k);
  return d <= TODAY ? "hari" : d === addDays(TODAY, 1) ? "besok" : "nanti";
}

const catat = (k: Konten, teks: string): CatatanFu[] => [...(k.fu ?? []), { id: Math.random().toString(36).slice(2, 9), tgl: TODAY, teks, auto: true }];

/** Pindah ke langkah berikutnya; lewati Follow up pelunasan kalau kerja samanya sudah lunas. */
export function maju(k: Konten, deal?: Deal): Konten {
  let stage = k.stage + 1;
  const a = alurOf(k);
  if (a[stage]?.id === "lunas" && deal?.bayar === "Lunas") stage++;
  return { ...k, stage: Math.min(a.length, stage), menunggu: false, sejak: undefined, tenggat: undefined };
}

/** Tombol utama kartu: langkah "kirim" masuk ke Followup brand, langkah lain langsung maju. */
export function selesaikan(k: Konten, deal?: Deal): Konten {
  const l = langkahOf(k);
  if (l?.tunggu && !k.menunggu) return { ...k, menunggu: true, sejak: TODAY, tenggat: undefined, fu: catat(k, `${l.nama}: terkirim`) };
  return maju(k, deal);
}

/** Brand setuju / sudah bayar. */
export function disetujui(k: Konten, deal?: Deal): Konten {
  const l = langkahOf(k);
  const teks = l?.id === "lunas" ? "Sudah dibayar lunas" : l?.id === "ratecard" ? "Brand setuju dengan rate" : `${l?.nama.replace(/^Kirim /, "").replace(/ ke brand$/, "")} disetujui brand`;
  return { ...maju({ ...k, revisi: false, fu: catat(k, teks.charAt(0).toUpperCase() + teks.slice(1)) }, deal) };
}

/** Brand minta revisi: kembali ke langkah pengerjaan, tenggat hari ini. */
export function mintaRevisi(k: Konten, alasan?: string): Konten {
  const l = langkahOf(k);
  const ke = l?.revisi ? idxLangkah(k.alur ?? "daily", l.revisi) : k.stage;
  return { ...k, stage: ke, menunggu: false, sejak: undefined, tenggat: TODAY, revisi: true, fu: catat(k, `Revisi diminta${alasan ? `: ${alasan}` : ""}`) };
}

/** Status konten di menu Cuan mengikuti langkah tugas endorse. */
export function statusDeal(k: Konten): StatusKonten {
  const a = k.alur ?? "daily";
  if (beres(k) || k.stage > idxLangkah(a, "posting")) return "Posted";
  if (k.stage === idxLangkah(a, "posting")) return "Approved";
  if (k.revisi) return "Revisi";
  if (k.stage >= idxLangkah(a, "take")) return "Draft";
  return "Deal";
}

/** Saat invoice terkirim/lunas di Cuan, majukan tugas yang menunggu langkah itu. */
export function dariCuan(list: Konten[], deal: Deal): Konten[] {
  return list.map((k) => {
    if (k.dealId !== deal.id) return k;
    const l = langkahOf(k);
    if (l?.id === "invoice" && deal.bayar !== "Belum") return maju({ ...k, fu: catat(k, "Invoice terkirim") }, deal);
    if (l?.id === "lunas" && deal.bayar === "Lunas") return maju({ ...k, fu: catat(k, "Sudah dibayar lunas") }, deal);
    return k;
  });
}

/** Tugas endorse baru dari kerja sama di Cuan (rate sudah disetujui, lanjut invoice). */
export function tugasDariDeal(d: Deal, id: string): Konten {
  const pf: Platform = /tiktok/i.test(d.items.map((i) => i.desc).join(" ")) && !/reels|ig\b|instagram/i.test(d.items[0]?.desc ?? "") ? "tiktok" : /reels|ig\b|instagram|carousel/i.test(d.items[0]?.desc ?? "") ? "instagram" : "tiktok";
  return { id, title: `${d.items[0]?.desc ?? "Konten"} ${d.brand}`, platform: pf, date: d.postDate, stage: 1, alur: "endorse", brand: d.brand, dealId: d.id, prioritas: "tinggi", asal: "Cuan", format: pf === "instagram" ? "Reels" : "Video" };
}

/** Cari postingan yang cocok dengan tautan (TikTok /video/ID, Instagram /p/ atau /reel/KODE). */
export function postDariLink(posts: Post[], link?: string): Post | undefined {
  if (!link) return undefined;
  const kunci = link.match(/\/video\/([\w-]{3,})/)?.[1] ?? link.match(/\/(?:p|reel|reels|tv)\/([\w-]{5,})/)?.[1];
  if (kunci) {
    const re = new RegExp(`(^|[/|])${kunci.replace(/[-]/g, "\\-")}($|[^\\w-])`);
    return posts.find((p) => p.id === kunci || re.test(p.link ?? "") || re.test(p.id));
  }
  const bersih = link.trim().replace(/[?#].*$/, "").replace(/\/$/, "");
  return posts.find((p) => (p.link ?? "").replace(/\/$/, "") === bersih || p.id === bersih);
}

const UMUM = new Set(["yang", "dan", "untuk", "ini", "itu", "dari", "dengan", "part", "video", "konten", "tiktok", "reels", "instagram", "aku", "kamu", "biar", "jadi", "buat", "cara", "tips", "fyp"]);
const kataJudul = (s: string) => new Set(s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !UMUM.has(w)));
/** Seberapa mirip dua judul: porsi kata penting yang sama (0..1). */
export function miripJudul(a: string, b: string) {
  const A = kataJudul(a);
  const B = kataJudul(b);
  if (A.size < 2 || B.size < 2) return 0;
  let n = 0;
  A.forEach((w) => B.has(w) && n++);
  return n / Math.min(A.size, B.size);
}
const tglPost = (p: Post) => dateOf(p.day).toISOString().slice(0, 10);

/**
 * Postingan hasil impor/sinkron yang jelas milik tugas ini: platform sama, terbit paling jauh 5 hari dari
 * rencana, dan judulnya mirip atau menyebut brand. Kalau ada dua calon sama kuat, tidak dipilih (tidak menebak).
 */
export function postUntuk(k: Konten, pf: Platform, posts: Post[], dipakai: Set<string>): Post | undefined {
  const brand = (k.alur === "endorse" && k.brand?.trim().toLowerCase()) || "";
  const skor = posts
    .filter((p) => p.platform === pf && !dipakai.has(p.id) && Math.abs(selisih(k.date, tglPost(p))) <= 5)
    .map((p) => {
      const m = miripJudul(k.title, p.title);
      const b = brand.length > 2 && `${p.title} ${p.topic}`.toLowerCase().includes(brand) ? 0.6 : 0;
      return { p, s: Math.max(m, b) + (m >= 0.5 && b ? 0.3 : 0) - Math.abs(selisih(k.date, tglPost(p))) * 0.01 };
    })
    .filter((x) => x.s >= 0.5)
    .sort((a, b) => b.s - a.s);
  if (!skor.length || (skor[1] && skor[0].s - skor[1].s < 0.05)) return undefined;
  return skor[0].p;
}

/**
 * Sambungkan tugas ke postingan yang sudah terbit tanpa tempel link manual. Tugas yang belum melewati
 * langkah Posting ikut maju. Hasil null berarti tidak ada yang berubah.
 */
export function tautkanOtomatis(list: Konten[], posts: Post[]): Konten[] | null {
  if (!posts.length) return null;
  const dipakai = new Set<string>();
  for (const k of list) for (const l of [k.link, k.link2]) { const p = postDariLink(posts, l); if (p) dipakai.add(p.id); }
  let ubah = false;
  const out = list.map((k) => {
    if (k.tayang === "owning") return k;
    let nk = k;
    const pasang = (f: "link" | "link2", pf: Platform) => {
      if (nk[f]) return;
      const p = postUntuk(nk, pf, posts, dipakai);
      if (!p) return;
      dipakai.add(p.id);
      nk = { ...nk, [f]: p.link || p.id, fu: catat(nk, `Tersambung otomatis ke postingan ${pf === "instagram" ? "Instagram" : "TikTok"} "${p.title.slice(0, 60)}"`) };
    };
    pasang("link", k.tayang === "mirror" ? "tiktok" : k.platform);
    if (k.tayang === "mirror") pasang("link2", "instagram");
    if (nk === k) return k;
    ubah = true;
    const iPost = idxLangkah(k.alur ?? "daily", "posting");
    return iPost >= 0 && nk.stage <= iPost ? { ...nk, stage: iPost + 1, menunggu: false, sejak: undefined, tenggat: undefined, revisi: false } : nk;
  });
  return ubah ? out : null;
}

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
const fu = (n: number, teks: string): CatatanFu => ({ id: `f${n}${teks.length}`, tgl: d(n), teks });
export const KONTEN: Konten[] = [
  { id: "k1", title: "Cara bikin rate card part 4", platform: "tiktok", date: d(1), stage: 2, format: "Video", jam: "19:00", pilar: "Seri rate card", prioritas: "tinggi", hook: "Rate card pertamaku cuma 1 halaman, ini isinya", deskripsi: "Lanjutan seri: bagian syarat & ketentuan. Tunjukkan contoh 8 poin.", naskah: "Part 4: syarat yang wajib ada di rate card 📄 #ratecard #kontenkreator", checklist: cek("Video", 4), catatan: "Rekam layar dashboard rate card." },
  { id: "k2", title: "Reels Kreasi Studio", platform: "instagram", tayang: "mirror", date: d(6), stage: 6, alur: "endorse", menunggu: true, sejak: d(-2), dealId: "d1", brand: "Kreasi Studio", format: "Reels", jam: "12:00", pilar: "Kerja sama", prioritas: "tinggi", hook: "Edit 1 video cuma 10 menit pakai template ini", deskripsi: "Brief Kreasi Studio: 30–45 detik, tunjukkan 3 template, CTA kode diskon.", checklist: cek("Reels", 5), referensi: "https://www.instagram.com/", fu: [fu(-12, "Brand setuju dengan rate"), fu(-11, "Invoice terkirim"), fu(-8, "Storyline disetujui brand"), fu(-2, "Kirim draft ke brand: terkirim"), fu(0, "Sudah chat Rina di WA, katanya dicek tim hari ini")] },
  { id: "k3", title: "Setup ngonten di kamar kos", platform: "instagram", date: d(1), stage: 1, format: "Carousel", jam: "18:00", pilar: "Gear & setup", prioritas: "sedang", hook: "Modal 300 ribu, kamar kos jadi studio", checklist: cek("Carousel", 1) },
  { id: "k4", title: "3 email pitching yang dibalas brand", platform: "tiktok", date: d(3), stage: 0, format: "Video", jam: "20:00", pilar: "Brand deal BTS", prioritas: "sedang", hook: "Email ini dibalas 4 dari 5 brand", checklist: cek("Video", 0) },
  { id: "k5", title: "Carousel Meja Kreator", platform: "instagram", date: d(9), stage: 3, alur: "endorse", menunggu: true, sejak: d(-1), dealId: "d4", brand: "Meja Kreator", format: "Carousel", pilar: "Kerja sama", prioritas: "tinggi", deskripsi: "6 slide sebelum-sesudah meja kerja, logo di slide terakhir.", checklist: cek("Carousel", 1), fu: [fu(-5, "Brand setuju dengan rate"), fu(-3, "Invoice terkirim"), fu(-1, "Kirim storyline ke brand: terkirim")] },
  { id: "k6", title: "Berapa penghasilan kreator 10rb followers?", platform: "tiktok", date: d(6), stage: 0, format: "Video", pilar: "Rate card & nego", prioritas: "sedang", checklist: cek("Video", 1) },
  { id: "k7", title: "Nego fee tanpa canggung", platform: "tiktok", date: d(0), stage: 3, format: "Video", jam: "19:00", pilar: "Rate card & nego", prioritas: "sedang", hook: "Brand nawar fee-mu? Jawab pakai kalimat ini", checklist: cek("Video", 5) },
  { id: "k8", title: "Video Ringlite", platform: "tiktok", date: d(-6), stage: 8, alur: "endorse", menunggu: true, sejak: d(-4), dealId: "d2", brand: "Ringlite", format: "Video", prioritas: "tinggi", link: "https://www.tiktok.com/@nayla.kreator/video/tiktok-32", fu: [fu(-6, "Sudah posting"), fu(-4, "Follow up pelunasan: terkirim"), fu(-1, "Andi bilang finance transfer minggu ini")] },
  { id: "k11", title: "Kopi Kerja: rutinitas pagi", platform: "tiktok", date: d(14), stage: 0, alur: "endorse", brand: "Kopi Kerja", format: "Video", prioritas: "sedang", deskripsi: "Brand reachout lewat WA, minta rate card untuk 1 video." },
  { id: "k9", title: "Hook 3 detik biar ga di-skip", platform: "tiktok", date: d(-2), stage: 4, format: "Video", pilar: "Tips pemula", prioritas: "sedang", checklist: cek("Video", 6), link: "https://www.tiktok.com/@nayla.kreator/video/tiktok-33" },
  { id: "k10", title: "Ngonten sambil kerja di kafe", platform: "tiktok", date: d(-4), stage: 4, format: "Video", pilar: "Day in my life", prioritas: "rendah", checklist: cek("Video", 6) },
];
