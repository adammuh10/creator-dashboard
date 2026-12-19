import { addDays, dpMasuk, isBarter, pilihBayar, TODAY, type Deal, type StatusKonten, type WaktuDP } from "./cuan";
export const selisihHari = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
import { dateOf } from "./dataset";
import type { Format, Platform, Post } from "./types";

/**
 * Alur kerja konten. Setiap to-do mulai dari Tulis storyline. Status pindah hanya lewat tombol konfirmasi
 * di detail tugas. Langkah ber-`tunggu` adalah posisi menunggu balasan brand (kolom Followup brand).
 * `off` = jatuh tempo langkah dari tanggal posting; `maks` = batas hari mengerjakan langkah itu.
 */
export type Alur = "daily" | "endorse";
export interface Langkah {
  id: string;
  nama: string;
  off: number;
  /** posisi menunggu balasan brand, dengan keterangan ini */
  tunggu?: string;
  /** langkah tujuan kalau brand minta revisi */
  revisi?: string;
  /** batas hari mengerjakan langkah ini sebelum muncul peringatan */
  maks?: number;
  /** langkah gerbang: menunggu DP atau barang dari brand sebelum lanjut */
  gerbang?: "dp" | "barang";
}
export const ALUR: Record<Alur, Langkah[]> = {
  daily: [
    { id: "storyline", nama: "Tulis storyline", off: -3 },
    { id: "take", nama: "Take konten", off: -2, maks: 3 },
    { id: "draft", nama: "Edit video", off: -1, maks: 3 },
    { id: "posting", nama: "Siap posting", off: 0 },
  ],
  endorse: [
    { id: "storyline", nama: "Tulis storyline", off: -10 },
    { id: "kirim-sl", nama: "Storyline terkirim ke brand", off: -8, tunggu: "Menunggu approval storyline", revisi: "storyline" },
    { id: "take", nama: "Take konten", off: -6, maks: 3 },
    { id: "draft", nama: "Edit draft video", off: -4, maks: 3 },
    { id: "kirim-draft", nama: "Draft terkirim ke brand", off: -2, tunggu: "Menunggu approval draft", revisi: "draft" },
    { id: "posting", nama: "Siap posting", off: 0 },
  ],
};
/**
 * Gerbang dari syarat kerja sama: DP di awal (sebelum storyline), DP setelah storyline disetujui
 * (sebelum produksi), dan barang barter yang harus datang sebelum take.
 */
export interface Gerbang { dp?: WaktuDP; barang?: boolean }
/** Langkah pertama endorse: brand belum mengirim brief. */
const G_BRIEF: Langkah = { id: "brief", nama: "Menunggu brief", off: -14, tunggu: "Menunggu brief dari brand" };
const G_DP_AWAL: Langkah = { id: "dp-awal", nama: "Menunggu DP", off: -12, tunggu: "Menunggu DP masuk dari brand", gerbang: "dp" };
const G_DP_SL: Langkah = { id: "dp-sl", nama: "Menunggu DP", off: -7, tunggu: "Menunggu DP masuk dari brand", gerbang: "dp" };
const G_BARANG: Langkah = { id: "barang", nama: "Menunggu barang", off: -7, tunggu: "Menunggu barang dikirim brand", gerbang: "barang" };
const cacheAlur = new Map<string, Langkah[]>();
/** Versi alur di data tersimpan. Data tanpa versi memakai alur lama dan dimigrasi otomatis. */
export const VERSI_ALUR = 2;
const LAMA: Record<Alur, string[]> = {
  daily: ["storyline", "take", "draft", "posting"],
  endorse: ["ratecard", "invoice", "storyline", "kirim-sl", "take", "draft", "kirim-draft", "posting", "lunas", "insight"],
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
  jam?: string; // HH:MM saat dicatat (catatan lama tidak punya)
}
export const jamSekarang = () => new Date().toTimeString().slice(0, 5);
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
  date: string; // tanggal posting YYYY-MM-DD; "" = belum diisi (diisi saat mau posting)
  stage: number; // indeks langkah di ALUR; = panjang alur berarti beres
  alur?: Alur; // kosong = daily
  menunggu?: boolean; // sudah dikirim ke brand, menunggu balasan
  sejak?: string; // mulai menunggu
  tenggat?: string; // jatuh tempo langkah ini kalau digeser manual
  revisi?: boolean; // brand minta revisi di putaran ini
  fu?: CatatanFu[]; // catatan follow up
  link?: string; // tautan postingan setelah terbit
  dealId?: string; // kerja sama di menu Endorsement
  brand?: string;
  format?: Format;
  jam?: string; // jam unggah "19:00"
  pilar?: string; // pilar konten / topik / seri
  prioritas?: Prioritas;
  hook?: string; // 3 detik pertama
  deskripsi?: string; // ide / alur
  naskah?: string; // naskah atau caption
  /** saran AI yang belum dipakai/dibuang: tetap ada walau detail tugas ditutup */
  aiSaran?: { mode: "baru" | "gaya" | "bagian"; teks: string; rentang?: [number, number] };
  referensi?: string; // tautan inspirasi
  sampul?: string; // lama: sampul yang dulu diunggah manual (sekarang sampul diambil dari postingan yang cocok)
  checklist?: Cek[];
  catatan?: string;
  tayang?: Tayang;
  akun?: string; // akun yang mengunggah, mis. @tipscareer
  docs?: string; // link Google Docs storyline
  link2?: string; // link postingan Instagram untuk konten mirroring
  asal?: string; // dari mana tugas ini dibuat, mis. "Bank ide · Tren" atau "Endorsement"
  v?: number; // versi alur (VERSI_ALUR)
  briefLink?: string; // link brief dari brand
  briefFile?: string; // nama dokumen brief yang diunggah (isinya masuk ke deskripsi)
  briefTeks?: string; // isi dokumen brief yang dimasukkan ke deskripsi (supaya bisa dihapus/diganti tanpa menghapus tulisan sendiri)
  gaya?: string; // gaya tulisan storyline: profesional, santai, …
  gerbang?: Gerbang; // syarat DP/barang dari kerja sama (endorse saja)
  /** alur endorse diawali langkah Menunggu brief. Data lama tanpa tanda ini dimigrasi (stage +1), supaya tab
   *  yang masih memakai kode lama tidak salah membaca lalu menimpa statusnya. */
  pakaiBrief?: boolean;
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

/** Langkah-langkah tugas ini: alur dasar; untuk endorse diawali Menunggu brief, plus gerbang DP/barang kalau ada syaratnya. */
export function alurOf(k: Pick<Konten, "alur" | "gerbang" | "pakaiBrief">): Langkah[] {
  if ((k.alur ?? "daily") !== "endorse") return ALUR.daily;
  const g = k.gerbang;
  const b = !!k.pakaiBrief;
  if (!g?.dp && !g?.barang && !b) return ALUR.endorse;
  const kunci = `${g?.dp ?? ""}|${g?.barang ? 1 : 0}|${b ? 1 : 0}`;
  let r = cacheAlur.get(kunci);
  if (!r) {
    r = [...ALUR.endorse];
    const sisip = [...(g?.dp === "storyline" ? [G_DP_SL] : []), ...(g?.barang ? [G_BARANG] : [])];
    r.splice(r.findIndex((l) => l.id === "take"), 0, ...sisip);
    if (g?.dp === "awal") r.unshift(G_DP_AWAL);
    if (b) r.unshift(G_BRIEF);
    cacheAlur.set(kunci, r);
  }
  return r;
}
export const beres = (k: Konten) => k.stage >= alurOf(k).length;
export const langkahOf = (k: Konten): Langkah | undefined => alurOf(k)[k.stage];
/** Warna label status konten, seperti opsi status di Notion: tiap status punya warna sendiri (nama sama = warna sama). */
const WARNA_LANGKAH: Record<string, string> = {
  brief: "#8db600", // hijau limau
  storyline: "#8b8d98", // abu
  "kirim-sl": "#d6409f", // pink
  "dp-awal": "#f76b15", // oranye
  "dp-sl": "#f76b15",
  barang: "#a18072", // cokelat
  take: "#3e7bfa", // biru
  draft: "#12a594", // teal
  "kirim-draft": "#e2a400", // kuning
  posting: "#8e4ec6", // ungu
};
export const WARNA_SELESAI = "#30a46c"; // hijau
export const warnaLangkah = (l?: Pick<Langkah, "id"> | null) => (l ? WARNA_LANGKAH[l.id] ?? "#8b8d98" : WARNA_SELESAI);
export const warnaStatus = (k: Konten) => (beres(k) ? WARNA_SELESAI : warnaLangkah(langkahOf(k)));
export const idxLangkah = (k: Pick<Konten, "alur" | "gerbang" | "pakaiBrief">, id: string) => alurOf(k).findIndex((l) => l.id === id);
/** Jatuh tempo langkah yang sedang dikerjakan; kosong kalau tanggal posting dan tenggat belum diisi. */
export const dueOf = (k: Konten): string | undefined => k.tenggat ?? (k.date ? addDays(k.date, langkahOf(k)?.off ?? 0) : undefined);
const selisih = selisihHari;
export const telatHari = (k: Konten) => {
  const d = dueOf(k);
  return beres(k) || k.menunggu || !d ? 0 : Math.max(0, selisih(d, TODAY));
};
export const lamaMenunggu = (k: Konten) => (k.menunggu && k.sejak ? Math.max(0, selisih(k.sejak, TODAY)) : 0);
export function kolomOf(k: Konten): KolomId {
  if (beres(k)) return "beres";
  if (k.menunggu) return "fu";
  const d = dueOf(k);
  if (!d) return "nanti";
  return d <= TODAY ? "hari" : d === addDays(TODAY, 1) ? "besok" : "nanti";
}
/** Sudah berapa hari langkah ini dikerjakan, kalau melewati batasnya (take dan edit maks 3 hari). */
export function macetHari(k: Konten): number {
  const l = langkahOf(k);
  if (!l?.maks || !k.sejak || beres(k)) return 0;
  const d = selisih(k.sejak, TODAY);
  return d > l.maks ? d : 0;
}
export const pesanMacet = (k: Konten, d = macetHari(k)) => (langkahOf(k)?.id === "take" ? `Sudah ${d} hari belum di-take` : `Sudah ${d} hari draft video belum dikerjakan`);

/** Label tombol konfirmasi untuk maju dari langkah ini (dipakai di kartu dan detail). */
export function aksiBerikut(k: Konten): string {
  const id = langkahOf(k)?.id;
  const e = k.alur === "endorse";
  if (beres(k)) return "Lihat postingan";
  if (id === "brief") return "Brief sudah diterima";
  if (id === "storyline") return !e ? "Mulai take konten" : k.naskah?.trim() || k.docs ? "Kirim storyline ke brand" : "Tulis storyline";
  if (id === "dp-awal" || id === "dp-sl") return "DP sudah masuk";
  if (id === "barang") return "Barang sudah diterima";
  if (id === "kirim-sl") return alurOf(k)[k.stage + 1]?.gerbang ? "Storyline disetujui" : "Take konten";
  if (id === "take") return e ? "Edit draft video" : "Edit video";
  if (id === "draft") return e ? "Kirim draft ke brand" : "Video siap diposting";
  if (id === "kirim-draft") return "Video siap diposting";
  return "Sudah terposting";
}

/** Ubah data tersimpan dari alur lama (rate card, invoice, pelunasan, insight) ke alur sekarang. */
/** Tugas endorse lama belum punya langkah Menunggu brief: pasang langkahnya, status tetap di langkah yang sama. */
const tambahBrief = (k: Konten): Konten => (k.alur === "endorse" && !k.pakaiBrief ? { ...k, pakaiBrief: true, stage: k.stage + 1 } : k);
export function migrasiKonten(k: Konten): Konten {
  if (k.v === VERSI_ALUR) return tambahBrief(k);
  const a = k.alur ?? "daily";
  const baru = ALUR[a];
  const id = LAMA[a][k.stage];
  let stage = baru.length;
  if (id) {
    const i = baru.findIndex((l) => l.id === id);
    if (i >= 0) stage = i;
    else if (id === "ratecard" || id === "invoice") stage = 0;
    // langkah lama "kirim ke brand" yang belum dikirim = storyline/draft siap dikirim
    if (baru[stage]?.tunggu && !k.menunggu) stage = Math.max(0, stage - 1);
  }
  const t = !!baru[stage]?.tunggu;
  return tambahBrief({ ...k, stage, menunggu: t, sejak: t ? k.sejak ?? TODAY : k.sejak, v: VERSI_ALUR });
}
export const migrasiSemua = (l: Konten[]) => (l.some((k) => k.v !== VERSI_ALUR || (k.alur === "endorse" && !k.pakaiBrief)) ? l.map(migrasiKonten) : l);

export const catat = (k: Konten, teks: string): CatatanFu[] => [...(k.fu ?? []), { id: Math.random().toString(36).slice(2, 9), tgl: TODAY, jam: jamSekarang(), teks, auto: true }];

/** Pindah ke langkah tertentu; posisi menunggu brand otomatis masuk kolom Followup brand. */
export function keLangkah(k: Konten, stage: number, teks?: string, extra: Partial<Konten> = {}): Konten {
  const a = alurOf(k);
  const s = Math.max(0, Math.min(a.length, stage));
  return { ...k, ...extra, stage: s, menunggu: !!a[s]?.tunggu, sejak: TODAY, tenggat: undefined, v: VERSI_ALUR, fu: teks ? catat(k, teks) : k.fu };
}
export const maju = (k: Konten, teks?: string, extra: Partial<Konten> = {}) => keLangkah(k, k.stage + 1, teks, extra);
/** Brand setuju: lanjut ke langkah berikutnya (catatan dari brand ikut tercatat). */
export const disetujui = (k: Konten, catatan?: string, extra: Partial<Konten> = {}) =>
  maju(k, `${langkahOf(k)?.id === "kirim-sl" ? "Storyline" : "Draft"} disetujui brand${catatan ? `. Catatan: ${catatan}` : ""}`, { revisi: false, ...extra });

/** Brand minta revisi: kembali ke langkah pengerjaan dengan tanda revisi. */
export function mintaRevisi(k: Konten, alasan?: string): Konten {
  const l = langkahOf(k);
  const ke = l?.revisi ? idxLangkah(k, l.revisi) : k.stage;
  return keLangkah(k, ke, `Revisi diminta${alasan ? `: ${alasan}` : ""}`, { revisi: true, tenggat: TODAY });
}

/** Status konten di menu Endorsement mengikuti langkah tugas endorse. */
export function statusDeal(k: Konten): StatusKonten {
  if (beres(k)) return "Posted";
  if (k.stage === idxLangkah(k, "posting")) return "Approved";
  if (k.revisi) return "Revisi";
  if (k.stage >= idxLangkah(k, "take")) return "Draft";
  return "Deal";
}

/** Syarat DP/barang dari kerja sama, untuk tugas endorse-nya. */
export function gerbangDari(d?: Deal): Gerbang | undefined {
  if (!d) return undefined;
  const g: Gerbang = {};
  if (isBarter(d)) g.barang = true;
  else if (d.dp) g.dp = d.dp;
  return g.dp || g.barang ? g : undefined;
}
const samaGerbang = (a?: Gerbang, b?: Gerbang) => (a?.dp ?? "") === (b?.dp ?? "") && !!a?.barang === !!b?.barang;
/**
 * Pasang/ubah gerbang tugas saat syarat kerja sama berubah. Posisi tetap di langkah yang sama; kalau langkahnya
 * hilang (mis. DP dihapus saat sedang menunggu DP), pindah ke langkah sesudahnya.
 */
export function aturGerbang(k: Konten, g: Gerbang | undefined): Konten {
  if (k.alur !== "endorse" || samaGerbang(k.gerbang, g)) return k;
  const lama = alurOf(k);
  const nk: Konten = { ...k, gerbang: g?.dp || g?.barang ? g : undefined };
  const baru = alurOf(nk);
  if (beres(k)) return { ...nk, stage: baru.length };
  let stage = -1;
  for (let i = k.stage; i < lama.length && stage < 0; i++) stage = baru.findIndex((l) => l.id === lama[i].id);
  if (stage < 0) stage = baru.length;
  if (baru[stage]?.id === lama[k.stage]?.id) return { ...nk, stage };
  return { ...nk, stage, menunggu: !!baru[stage]?.tunggu, sejak: TODAY, tenggat: undefined };
}
/** Gerbang ini sudah terpenuhi oleh status bayar kerja sama? */
export const gerbangTerpenuhi = (l: Langkah | undefined, d: Deal | undefined) => !!l?.gerbang && !!d && (l.gerbang === "dp" ? dpMasuk(d) : d.bayar === "Lunas");
/** Lewati gerbang yang sudah terpenuhi (DP sudah masuk / barang sudah datang). */
export function lewatiGerbang(k: Konten, d?: Deal): Konten {
  let nk = k;
  for (let i = 0; i < 3 && gerbangTerpenuhi(langkahOf(nk), d); i++) nk = maju(nk, langkahOf(nk)!.gerbang === "dp" ? "DP sudah masuk (dari Endorsement)" : "Barang sudah diterima (dari Endorsement)");
  return nk;
}
/** Tugas mengikuti kerja samanya: gerbang sesuai syarat, gerbang yang sudah terpenuhi dilewati. */
export const tugasIkutDeal = (k: Konten, d: Deal) => lewatiGerbang(aturGerbang(k, gerbangDari(d)), d);
/** Kerja sama diubah (Endorsement / tabel To-do): tugasnya ikut, lalu status konten kerja sama mengikuti tugasnya. */
export function terapkanDeal(d: Deal, list: Konten[]): { deal: Deal; list: Konten[] } {
  let deal = d;
  const baru = list.map((k) => {
    if (k.dealId !== d.id) return k;
    const nk = tugasIkutDeal(k, d);
    if (nk !== k) deal = { ...deal, konten: statusDeal(nk) };
    return nk;
  });
  return { deal, list: baru };
}
/**
 * Kerja sama mengikuti tugasnya: status konten, tanggal posting, dan kalau tugas baru saja lewat dari langkah
 * gerbang (DP masuk / barang diterima dikonfirmasi di To-do), status bayarnya ikut.
 */
export function dealIkutTugas(d: Deal, k: Konten, sebelum?: Konten): Deal {
  let nd: Deal = { ...d, konten: statusDeal(k), postDate: k.date };
  const g = sebelum && k.stage > sebelum.stage ? langkahOf(sebelum)?.gerbang : undefined;
  if (g === "dp" && !dpMasuk(nd)) nd = pilihBayar(nd, "dp");
  if (g === "barang" && nd.bayar !== "Lunas") nd = pilihBayar(nd, "terima");
  return nd;
}

/** Tugas endorse baru dari kerja sama di Endorsement: mulai dari Menunggu brief. */
export function tugasDariDeal(d: Deal, id: string): Konten {
  const pf: Platform = /tiktok/i.test(d.items.map((i) => i.desc).join(" ")) && !/reels|ig\b|instagram/i.test(d.items[0]?.desc ?? "") ? "tiktok" : /reels|ig\b|instagram|carousel/i.test(d.items[0]?.desc ?? "") ? "instagram" : "tiktok";
  const k: Konten = { id, title: `${d.items[0]?.desc ?? "Konten"} ${d.brand}`, platform: pf, date: d.postDate, stage: 0, v: VERSI_ALUR, pakaiBrief: true, alur: "endorse", brand: d.brand, dealId: d.id, prioritas: "tinggi", asal: "Endorsement", akun: d.akun || undefined, format: pf === "instagram" ? "Reels" : "Video", gerbang: gerbangDari(d) };
  const a = alurOf(k);
  return lewatiGerbang({ ...k, menunggu: !!a[0]?.tunggu, sejak: TODAY }, d);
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
  // tanpa tanggal posting tidak ada patokan waktu: tidak menebak
  if (!k.date) return undefined;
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
export function tautkanOtomatis(asli: Konten[], posts: Post[]): Konten[] | null {
  const list = migrasiSemua(asli);
  if (!posts.length) return list === asli ? null : list;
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
    const iPost = idxLangkah(k, "posting");
    return iPost >= 0 && nk.stage <= iPost ? { ...nk, stage: iPost + 1, menunggu: false, sejak: TODAY, tenggat: undefined, revisi: false, v: VERSI_ALUR } : nk;
  });
  return ubah ? out : list === asli ? null : list;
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
const KONTEN_LAMA: Konten[] = [
  { id: "k1", title: "Cara bikin rate card part 4", platform: "tiktok", date: d(1), stage: 2, format: "Video", jam: "19:00", pilar: "Seri rate card", prioritas: "tinggi", hook: "Rate card pertamaku cuma 1 halaman, ini isinya", deskripsi: "Lanjutan seri: bagian syarat & ketentuan. Tunjukkan contoh 8 poin.", naskah: "Part 4: syarat yang wajib ada di rate card 📄 #ratecard #kontenkreator", checklist: cek("Video", 4), catatan: "Rekam layar dashboard rate card." },
  { id: "k2", title: "Reels Kreasi Studio", platform: "instagram", tayang: "mirror", date: d(6), stage: 6, alur: "endorse", menunggu: true, sejak: d(-2), dealId: "d1", brand: "Kreasi Studio", format: "Reels", jam: "12:00", pilar: "Kerja sama", prioritas: "tinggi", hook: "Edit 1 video cuma 10 menit pakai template ini", deskripsi: "Brief Kreasi Studio: 30–45 detik, tunjukkan 3 template, CTA kode diskon.", checklist: cek("Reels", 5), referensi: "https://www.instagram.com/", fu: [fu(-12, "Brand setuju dengan rate"), fu(-11, "Invoice terkirim"), fu(-8, "Storyline disetujui brand"), fu(-2, "Kirim draft ke brand: terkirim"), fu(0, "Sudah chat Rina di WA, katanya dicek tim hari ini")] },
  { id: "k3", title: "Setup ngonten di kamar kos", platform: "instagram", date: d(1), stage: 1, format: "Carousel", jam: "18:00", pilar: "Gear & setup", prioritas: "sedang", hook: "Modal 300 ribu, kamar kos jadi studio", checklist: cek("Carousel", 1) },
  { id: "k4", title: "3 email pitching yang dibalas brand", platform: "tiktok", date: d(3), stage: 0, format: "Video", jam: "20:00", pilar: "Brand deal BTS", prioritas: "sedang", hook: "Email ini dibalas 4 dari 5 brand", checklist: cek("Video", 0) },
  { id: "k5", title: "Carousel Meja Kreator", platform: "instagram", date: d(9), stage: 3, alur: "endorse", menunggu: true, sejak: d(-1), dealId: "d4", brand: "Meja Kreator", format: "Carousel", pilar: "Kerja sama", prioritas: "tinggi", deskripsi: "6 slide sebelum-sesudah meja kerja, logo di slide terakhir.", checklist: cek("Carousel", 1), fu: [fu(-5, "Brand setuju dengan rate"), fu(-3, "Invoice terkirim"), fu(-1, "Kirim storyline ke brand: terkirim")] },
  { id: "k6", title: "Berapa penghasilan kreator 10rb followers?", platform: "tiktok", date: d(6), stage: 0, format: "Video", pilar: "Rate card & nego", prioritas: "sedang", checklist: cek("Video", 1) },
  { id: "k7", title: "Nego fee tanpa canggung", platform: "tiktok", date: d(0), stage: 3, format: "Video", jam: "19:00", pilar: "Rate card & nego", prioritas: "sedang", hook: "Brand nawar fee-mu? Jawab pakai kalimat ini", checklist: cek("Video", 5) },
  { id: "k8", title: "Video Ringlite", platform: "tiktok", date: d(-6), stage: 8, alur: "endorse", menunggu: true, sejak: d(-4), dealId: "d2", brand: "Ringlite", format: "Video", prioritas: "tinggi", link: "https://www.tiktok.com/@nayla.kreator/video/tiktok-32", fu: [fu(-6, "Sudah posting"), fu(-4, "Follow up pelunasan: terkirim"), fu(-1, "Andi bilang finance transfer minggu ini")] },
  { id: "k11", title: "Kopi Kerja: rutinitas pagi", platform: "tiktok", date: d(14), stage: 0, v: VERSI_ALUR, pakaiBrief: true, menunggu: true, sejak: d(-2), alur: "endorse", brand: "Kopi Kerja", format: "Video", prioritas: "sedang", deskripsi: "Brand reachout lewat WA, minta rate card untuk 1 video." },
  { id: "k9", title: "Hook 3 detik biar ga di-skip", platform: "tiktok", date: d(-2), stage: 4, format: "Video", pilar: "Tips pemula", prioritas: "sedang", checklist: cek("Video", 6), link: "https://www.tiktok.com/@nayla.kreator/video/tiktok-33" },
  { id: "k10", title: "Ngonten sambil kerja di kafe", platform: "tiktok", date: d(-4), stage: 4, format: "Video", pilar: "Day in my life", prioritas: "rendah", checklist: cek("Video", 6) },
];
// tugas endorse dengan syarat DP / barter (alur sekarang, tanpa migrasi)
const endorseDemo = (x: Omit<Konten, "v" | "alur" | "prioritas" | "asal">): Konten => ({ ...x, v: VERSI_ALUR, alur: "endorse", prioritas: "tinggi", asal: "Endorsement" });
const KONTEN_SYARAT: Konten[] = [
  endorseDemo({ id: "k12", title: "Reels GlowLab", platform: "instagram", format: "Reels", date: d(12), stage: 2, gerbang: { dp: "storyline" }, menunggu: true, sejak: d(-1), dealId: "d10", brand: "GlowLab", jam: "19:00", deskripsi: "Brief GlowLab: rutinitas skincare malam, tunjukkan tekstur serum, CTA kode diskon.", naskah: "Hook: kulit kusam habis begadang? Ini rutinitas 3 langkahku.", fu: [fu(-5, "Storyline dikirim ke brand"), fu(-1, "Storyline disetujui brand"), fu(-1, "Invoice DP 50% terkirim")] }),
  endorseDemo({ id: "k13", title: "Video Serum Pagi", platform: "tiktok", format: "Video", date: d(10), stage: 2, gerbang: { barang: true }, menunggu: true, sejak: d(-2), dealId: "d11", brand: "Serum Pagi", deskripsi: "Barter: 2 botol serum + 1 toner. Review jujur setelah pakai 5 hari.", naskah: "Hook: aku coba serum lokal ini 5 hari, hasilnya...", fu: [fu(-4, "Storyline disetujui brand"), fu(-2, "Brand kirim barang, resi sudah dibagikan")] }),
  endorseDemo({ id: "k14", title: "Video Tas Ringkas", platform: "tiktok", format: "Video", date: d(8), stage: 3, gerbang: { dp: "awal" }, sejak: d(-1), dealId: "d12", brand: "Tas Ringkas", jam: "20:00", deskripsi: "Isi tas kerja harian, fokus kompartemen laptop.", naskah: "Hook: semua ini muat di satu tas?", fu: [fu(-4, "DP sudah masuk"), fu(-3, "Storyline dikirim ke brand"), fu(-1, "Storyline disetujui brand")] }),
];
export const KONTEN: Konten[] = [...KONTEN_LAMA, ...KONTEN_SYARAT].map(migrasiKonten);
