// Strategi dari data sendiri: seri, daur ulang lintas platform, pola judul,
// eksperimen, dan rencana 7 hari. Semua angka bisa dicek, tidak ada tebakan.
import { addDays, TODAY } from "./cuan";
import { audienceOf, bestTimes, median, platformsOf, weeklyTarget } from "./data";
import { DS, weekday } from "./dataset";
import { HARI_PANJANG } from "./format";
import { PLATFORM_LABEL } from "./platforms";
import { medianPlatform, rasio } from "./rapor";
import type { Format, Platform, PlatformFilter, Post } from "./types";
import { koma } from "./lokal";

const urut = (ps: Post[]) => [...ps].sort((a, b) => a.day - b.day || a.hour - b.hour);
const basis = (f: PlatformFilter) => urut(DS.posts.filter((p) => platformsOf(f).includes(p.platform)));

/** Judul tanpa penanda bagian: "Hair oil part 4" dan "Hair oil part 1" jadi satu seri. */
export const kunciSeri = (t: string) =>
  t
    .toLowerCase()
    .replace(/\(carousel\)/g, "")
    .replace(/\bpart\s*\d+\b|\(\d+\)|#\d+\b|\bep(isode)?\.?\s*\d+\b|\bbagian\s*\d+\b/g, "")
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/* ---------- Seri ---------- */
export interface Seri {
  nama: string;
  posts: Post[];
  r: number[]; // ×median per bagian
  status: "Naik" | "Stabil" | "Turun";
  medR: number;
  jeda: number; // hari sejak bagian terakhir
  saran: string;
  platform: Platform;
}
export function seriKonten(f: PlatformFilter): Seri[] {
  const med = medianPlatform();
  const g = new Map<string, Post[]>();
  for (const p of basis(f)) {
    const k = kunciSeri(p.title);
    if (k.length > 2) g.set(k, [...(g.get(k) ?? []), p]);
  }
  return [...g.values()]
    .filter((ps) => ps.length >= 2)
    .map((ps) => {
      const r = ps.map((p) => rasio(p, med));
      const awal = median(r.slice(0, Math.ceil(r.length / 2)));
      const akhir = median(r.slice(-Math.ceil(r.length / 2)));
      const status: Seri["status"] = akhir >= awal * 1.1 ? "Naik" : akhir < awal * 0.75 && akhir < 1.3 ? "Turun" : "Stabil";
      const last = ps.at(-1)!;
      const nama = last.title.replace(/\s*\(carousel\)/i, "").replace(/\s*\(\d+\)$/, "").replace(/\s*part\s*\d+$/i, "");
      const best = ps.reduce((a, b) => (rasio(b, med) > rasio(a, med) ? b : a));
      const saran =
        status === "Turun"
          ? `Penonton mulai bosan. Ganti sudut pandang atau tutup seri dengan episode “hasil akhir”.`
          : status === "Naik"
            ? `Lagi naik. Unggah bagian ${ps.length + 1} secepatnya dan sebut bagian sebelumnya di 2 detik pertama.`
            : `Stabil. Lanjutkan bagian ${ps.length + 1}, coba hook baru supaya naik lagi.`;
      return { nama, posts: ps, r, status, medR: median(r), jeda: DS.days - 1 - last.day, saran, platform: best.platform };
    })
    .sort((a, b) => b.medR * Math.sqrt(b.posts.length) - a.medR * Math.sqrt(a.posts.length))
    .slice(0, 6);
}

/* ---------- Daur ulang lintas platform ---------- */
export interface Daur {
  post: Post;
  r: number;
  ke: Platform[];
}
const BISA: Record<Platform, Format[]> = {
  tiktok: ["Video", "Reels", "Shorts", "Carousel", "Foto"],
  instagram: ["Video", "Reels", "Shorts", "Carousel", "Foto"],
  youtube: ["Video", "Reels", "Shorts", "Video panjang"],
  facebook: ["Video", "Reels", "Shorts", "Carousel", "Foto"],
};
export function daurUlang(f: PlatformFilter): Daur[] {
  if (DS.platforms.length < 2) return [];
  const med = medianPlatform();
  const ada = new Map<string, Set<Platform>>();
  for (const p of DS.posts) {
    const k = kunciSeri(p.title);
    ada.set(k, (ada.get(k) ?? new Set()).add(p.platform));
  }
  return basis(f)
    .map((p) => ({ post: p, r: rasio(p, med), ke: DS.platforms.filter((x) => x !== p.platform && !ada.get(kunciSeri(p.title))?.has(x) && BISA[x].includes(p.format)) }))
    .filter((d) => d.r >= 1.4 && d.ke.length)
    .sort((a, b) => b.r - a.r)
    .filter((d, i, arr) => arr.findIndex((x) => kunciSeri(x.post.title) === kunciSeri(d.post.title)) === i)
    .slice(0, 6);
}
export const formatTujuan = (p: Platform): Format => (p === "instagram" ? "Reels" : p === "youtube" ? "Shorts" : "Video");

/* ---------- Pola judul ---------- */
const bersih = (t: string) => t.replace(/\(carousel\)/i, "").replace(/\bpart\s*\d+\b|\(\d+\)/gi, "").trim();
const CIRI: { nama: string; ket: string; tes: (t: string) => boolean }[] = [
  { nama: "Ada angka", ket: "“3 penyebab…”, “di bawah 50 ribu”", tes: (t) => /\d/.test(bersih(t)) },
  { nama: "Pertanyaan", ket: "“Kenapa…?”, “worth it?”", tes: (t) => /\?|^(kenapa|apa|gimana|bagaimana|kok|siapa|mana)\b/i.test(bersih(t)) },
  { nama: "Seri (part/bagian)", ket: "“part 2”, “(3)”", tes: (t) => /part\s*\d|\(\d+\)|bagian\s*\d/i.test(t) },
  { nama: "Cara / tips / urutan", ket: "“Urutan skincare…”", tes: (t) => /\b(cara|tips|urutan|langkah|tutorial|rutinitas)\b/i.test(t) },
  { nama: "Hemat / murah", ket: "“murah”, “ribu”, “budget”", tes: (t) => /murah|hemat|ribu|\brb\b|budget|diskon/i.test(t) },
  { nama: "Perbandingan", ket: "“vs”, “sebelum–sesudah”", tes: (t) => /\bvs\b|banding|sebelum|sesudah/i.test(t) },
  { nama: "Cerita pribadi", ket: "“aku”, “day in my life”", tes: (t) => /\b(aku|gue|gw|saya|my|day in|vlog|seharian)\b/i.test(t) },
  { nama: "Judul pendek (≤4 kata)", ket: "langsung ke inti", tes: (t) => bersih(t).split(/\s+/).filter(Boolean).length <= 4 },
];
export interface CiriJudul {
  nama: string;
  ket: string;
  /** kata/frasa yang sering dipakai kreator ini sendiri (bukan ciri umum) */
  khas?: string;
  n: number;
  dengan: number; // median ×median judul dengan ciri ini
  tanpa: number;
  lift: number;
  contoh?: Post;
}
/* kata yang tidak bermakna sebagai ciri judul */
const STOP = new Set(
  "yang di ke dari dan ini itu buat untuk aja ya kalian kamu aku ada bisa juga jadi lagi nih deh sih kok yg dgn dengan pada atau tapi biar kalau kalo udah sudah banget bgt gak ga nggak tidak mau sama the an to of and in for is my your on with this that you it eps ep episode part bagian next apalagi pake pakai gitu kali dong kan aja juga mana punya kita kami lebih paling semua satu " +
    "beberapa banyak sedikit hal orang hari minggu bulan tahun gimana bagaimana kenapa mengapa apa apakah siapa kapan dimana berapa " +
    "bikin terus dulu baru sekarang nanti besok kemarin pertama kedua terakhir ternyata emang memang cuma hanya harus tiap setiap akan masih " +
    "pernah belum saat waktu ketika karena soal tentang sampai hingga sejak sangat sekali makin semakin bukan jangan coba lihat liat tau tahu " +
    "kasih dapet dapat gue saya kak guys temen teman sendiri bareng beneran real enak cocok sering selalu tetap pas begini begitu kayak seperti " +
    "what how why when where who are was were get got all just can will new best top day time more most very really here there them they she his her".split(" "),
);
/* kata format/gaya konten: boleh jadi ciri judul, tapi bukan topik untuk rumus hook */
export const BUKAN_TOPIK = new Set("cara tips trik tutorial review unboxing haul vlog grwm pov part series seri storytime fyp viral trend tren challenge".split(" "));
const kataJudul = (t: string) =>
  bersih(t)
    .toLowerCase()
    .replace(/#[\p{L}\p{N}_]+/gu, " ")
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .map((w) => w.replace(/(.)\1{2,}/gu, "$1"))
    .filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));

/** Kata dan frasa dua kata yang sering muncul di judul kreator ini sendiri, diuji seperti ciri umum. */
function kataKhas(ps: Post[], med: Map<Platform, number>): CiriJudul[] {
  const doc = new Map<string, Set<string>>();
  for (const p of ps) {
    const w = kataJudul(p.title);
    const terms = new Set([...w, ...w.slice(1).map((x, i) => `${w[i]} ${x}`)]);
    for (const t of terms) doc.set(t, (doc.get(t) ?? new Set()).add(p.id));
  }
  const kandidat = [...doc.entries()]
    .filter(([, ids]) => ids.size >= 3 && ps.length - ids.size >= 3 && ids.size <= ps.length * 0.7)
    .map(([t, ids]) => {
      const ya = ps.filter((p) => ids.has(p.id));
      const tidak = ps.filter((p) => !ids.has(p.id));
      const dengan = median(ya.map((p) => rasio(p, med)));
      const tanpa = median(tidak.map((p) => rasio(p, med)));
      const contoh = [...ya].sort((a, b) => rasio(b, med) - rasio(a, med))[0];
      return { t, ids, c: { nama: `Kata “${t}”`, ket: `kata khasmu, ada di ${ids.size} judul`, khas: t, n: ids.size, dengan, tanpa, lift: tanpa ? dengan / tanpa : 0, contoh } as CiriJudul };
    })
    .sort((a, b) => b.c.n * Math.abs(Math.log(b.c.lift || 1)) - a.c.n * Math.abs(Math.log(a.c.lift || 1)));
  // frasa dua kata menggantikan kata tunggalnya kalau isinya hampir sama ("sound effect" vs "sound")
  const pilih: typeof kandidat = [];
  for (const k of kandidat) {
    const mirip = pilih.find((x) => (x.t.includes(k.t) || k.t.includes(x.t)) && [...k.ids].filter((id) => x.ids.has(id)).length >= Math.min(k.ids.size, x.ids.size) * 0.8);
    if (!mirip) pilih.push(k);
    if (pilih.length >= 4) break;
  }
  return pilih.map((x) => x.c);
}

export function polaJudul(f: PlatformFilter): CiriJudul[] {
  const med = medianPlatform();
  const ps = basis(f);
  const umum = CIRI.map((c) => {
    const ya = ps.filter((p) => c.tes(p.title));
    const tidak = ps.filter((p) => !c.tes(p.title));
    const dengan = median(ya.map((p) => rasio(p, med)));
    const tanpa = median(tidak.map((p) => rasio(p, med)));
    const contoh = [...ya].sort((a, b) => rasio(b, med) - rasio(a, med))[0];
    return { nama: c.nama, ket: c.ket, n: ya.length, dengan, tanpa, lift: tanpa ? dengan / tanpa : 0, contoh };
  }).filter((c) => c.n >= 3 && ps.length - c.n >= 3);
  return [...kataKhas(ps, med), ...umum].sort((a, b) => Math.abs(Math.log(b.lift || 1)) - Math.abs(Math.log(a.lift || 1)));
}

/** Topik untuk rumus hook: kata khas yang terbukti menaikkan views, bukan "Tanpa hashtag". */
// kata khas jadi topik hook hanya kalau jelas menaikkan views (≥1,3×); kalau tidak, pakai topik/niche
export const topikHookSemua = (ciri: CiriJudul[]) =>
  ciri.filter((c) => c.khas && c.lift >= 1.3 && c.khas.length >= 4 && !c.khas.split(" ").some((w) => BUKAN_TOPIK.has(w) || STOP.has(w))).map((c) => c.khas!);
export const topikHook = (ciri: CiriJudul[]) => topikHookSemua(ciri)[0] ?? null;

/** Rumus hook: pola (dengan [topik]) + contoh yang sudah diisi. Semua pola dibuat supaya tetap masuk akal untuk topik apa pun. */
export function rumusHook(topik: string, ciri: CiriJudul[]) {
  const t = topik.toLowerCase().trim();
  const T = t.charAt(0).toUpperCase() + t.slice(1);
  const naik = new Set(ciri.filter((c) => c.lift > 1.05).map((c) => c.nama));
  const semua = [
    { c: "Ada angka", r: "[angka] kesalahan soal [topik] yang sering dianggap benar", h: `3 kesalahan soal ${t} yang sering dianggap benar` },
    { c: "Pertanyaan", r: "Masih bingung soal [topik]? Mulai dari sini", h: `Masih bingung soal ${t}? Mulai dari sini` },
    { c: "Cerita pribadi", r: "Hal yang telat aku sadari soal [topik]", h: `Hal yang telat aku sadari soal ${t}` },
    { c: "Cara / tips / urutan", r: "[angka] tips soal [topik] yang jarang dibahas", h: `5 tips soal ${t} yang jarang dibahas` },
    { c: "Perbandingan", r: "[Topik]: mitos vs fakta", h: `${T}: mitos vs fakta` },
    { c: "Seri (part/bagian)", r: "[Topik] part 1: dari yang paling dasar", h: `${T} part 1: dari yang paling dasar` },
    { c: "Judul pendek (≤4 kata)", r: "Soal [topik], jujur aja", h: `Soal ${t}, jujur aja` },
  ];
  return [...semua.filter((x) => naik.has(x.c)), ...semua.filter((x) => !naik.has(x.c))].slice(0, 5).map((x) => ({ ...x, naik: naik.has(x.c) }));
}

/* ---------- Eksperimen ---------- */
export interface Eks {
  id: string;
  judul: string;
  hipotesis: string;
  cara: string;
  target: number; // views per postingan yang dianggap berhasil
  platform: Platform;
  jam?: number;
}
function jamAktif(f: PlatformFilter) {
  const a = audienceOf(f);
  if (!a || !a.active.some((r) => r.some((v) => v > 0))) return null;
  let best = { d: 0, h: 19, v: -1 };
  a.active.forEach((row, d) => row.forEach((v, h) => v > best.v && (best = { d, h, v })));
  return { ...best, active: a.active };
}
export function eksperimen(f: PlatformFilter): Eks[] {
  const med = medianPlatform();
  const ps = basis(f).slice(-60);
  if (ps.length < 5) return [];
  const pf = platformsOf(f);
  const utama = pf.reduce((a, b) => (ps.filter((p) => p.platform === b).length > ps.filter((p) => p.platform === a).length ? b : a));
  const target = Math.round((med.get(utama) ?? 0) * 1.2);
  const out: Eks[] = [];
  const ja = jamAktif(f);
  if (ja) {
    const n = ps.filter((p) => Math.abs(p.hour - ja.h) <= 1).length;
    if (n <= Math.max(2, ps.length * 0.15))
      out.push({ id: `jam-${ja.h}`, judul: `Unggah jam ${String(ja.h).padStart(2, "0")}.00`, hipotesis: `Followers-mu paling aktif ${HARI_PANJANG[ja.d]} sekitar jam ${ja.h}.00, tapi baru ${n} dari ${ps.length} postingan terakhir yang diunggah di jam itu.`, cara: `Unggah 2 konten biasa di jam ${ja.h}.00 minggu ini, jangan ubah hal lain.`, target, platform: utama, jam: ja.h });
  }
  const vids = ps.filter((p) => p.durationSec && p.format !== "Video panjang");
  const pendek = vids.filter((p) => p.durationSec! <= 30);
  if (vids.length >= 6 && pendek.length / vids.length < 0.35)
    out.push({ id: "durasi-30", judul: "Versi ≤30 detik", hipotesis: `Hanya ${pendek.length} dari ${vids.length} videomu yang ≤30 detik. Uji apakah versi pendek dapat views lebih tinggi dari biasanya.`, cara: "Ambil 2 ide minggu ini, potong jadi ≤30 detik: hook, 3 poin, penutup.", target, platform: utama });
  const ig = ps.filter((p) => p.platform === "instagram");
  const car = ig.filter((p) => p.format === "Carousel");
  if (pf.includes("instagram") && ig.length >= 5 && car.length / ig.length < 0.3)
    out.push({ id: "carousel", judul: "Carousel 5 slide", hipotesis: `Carousel baru ${car.length} dari ${ig.length} postingan Instagram-mu. Carousel paling sering disimpan, dan simpanan memperpanjang umur postingan.`, cara: "Ubah 1 video tips terbaik jadi carousel 5 slide dengan judul besar di slide pertama.", target: Math.round((med.get("instagram") ?? 0) * 1.2), platform: "instagram" });
  out.push({ id: "hook-ab", judul: "Dua hook, satu isi", hipotesis: "Hook menentukan apakah orang bertahan di 2 detik pertama. Dengan isi yang sama, perbedaan views hampir pasti dari hook.", cara: "Rekam satu isi dengan 2 pembuka berbeda. Unggah versi A di TikTok dan versi B di Reels/Shorts di jam yang sama.", target, platform: utama });
  const hariN = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ d, n: ps.filter((p) => weekday(p.day) === d).length }));
  const sepi = [...hariN].sort((a, b) => a.n - b.n)[0];
  if (ja && sepi.n <= 1) {
    const aktifSepi = ja.active[sepi.d].reduce((a, b) => a + b, 0);
    const berisi = ja.active.filter((r) => r.some((v) => v > 0));
    const rata = berisi.reduce((a, r) => a + r.reduce((x, y) => x + y, 0), 0) / Math.max(1, berisi.length);
    if (aktifSepi > 0 && aktifSepi >= rata * 0.9)
      out.push({ id: `hari-${sepi.d}`, judul: `Isi hari ${HARI_PANJANG[sepi.d]}`, hipotesis: `Kamu hampir tidak pernah unggah hari ${HARI_PANJANG[sepi.d]}, padahal followers-mu tetap aktif di hari itu.`, cara: `Jadwalkan 1 konten andalan hari ${HARI_PANJANG[sepi.d]} minggu ini.`, target, platform: utama });
  }
  return out.slice(0, 5);
}

/* ---------- Rencana 7 hari ---------- */
export interface Slot {
  date: string;
  hari: string;
  jam: string;
  platform: Platform;
  format: Format;
  judul: string;
  jenis: "Seri" | "Daur ulang" | "Andalan" | "Eksperimen";
  alasan: string;
  pilar: string;
  jamPaksa?: number;
}
export function rencana7(f: PlatformFilter, seri: Seri[], daur: Daur[], eks: Eks[], topik: string | null): Slot[] {
  const ps = basis(f);
  if (ps.length < 3) return [];
  const med = medianPlatform();
  const n = Math.min(7, Math.max(3, weeklyTarget(f)));
  const ja = jamAktif(f);
  const bt = bestTimes(ps);
  // Skor tiap hari minggu ini dari aktivitas followers, atau dari rata-rata views per hari kalau tidak ada data aktivitas
  // jam aktif dipakai hanya kalau ketujuh harinya ada datanya; kalau tidak, pakai views per hari dari postingan (bukan angka karangan)
  const lengkap = !!ja && ja.active.every((r) => r.some((v) => v > 0));
  const adaJam = (_d: number) => lengkap;
  const skorHari = (d: number) => (adaJam(d) ? ja!.active[d].reduce((a, b) => a + b, 0) : Math.max(...bt.grid[d]));
  const jamHari = (d: number) => {
    if (ja && adaJam(d)) {
      const row = ja.active[d];
      const h = row.indexOf(Math.max(...row));
      return Math.max(6, h - 1); // unggah 1 jam sebelum puncak
    }
    const b = bt.grid[d].indexOf(Math.max(...bt.grid[d]));
    return 6 + b * 3 + 1;
  };
  const tanggal = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i + 1));
  const wd = (iso: string) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7;
  const pilih = [...tanggal].sort((a, b) => skorHari(wd(b)) - skorHari(wd(a))).slice(0, n).sort();
  // Format & platform andalan: kombinasi dengan median ×median tertinggi
  const kombo = new Map<string, number[]>();
  for (const p of ps.slice(-60)) kombo.set(`${p.platform}|${p.format}`, [...(kombo.get(`${p.platform}|${p.format}`) ?? []), rasio(p, med)]);
  const andalan = [...kombo].filter(([, r]) => r.length >= 2).map(([k, r]) => ({ k, r: median(r) })).sort((a, b) => b.r - a.r);
  const [aPf, aFmt] = (andalan[0]?.k ?? `${ps.at(-1)!.platform}|${ps.at(-1)!.format}`).split("|") as [Platform, Format];
  const ide: Omit<Slot, "date" | "hari" | "jam">[] = [];
  const seriJalan = seri.filter((s) => s.status !== "Turun");
  if (seriJalan[0]) ide.push({ platform: seriJalan[0].platform, format: seriJalan[0].posts.at(-1)!.format, judul: `${seriJalan[0].nama} part ${seriJalan[0].posts.length + 1}`, jenis: "Seri", alasan: `Seri ${seriJalan[0].status.toLowerCase()}, median ${seriJalan[0].medR.toFixed(1).replace(".", koma())}× views biasanya.`, pilar: seriJalan[0].posts.at(-1)!.topic });
  if (daur[0]) ide.push({ platform: daur[0].ke[0], format: formatTujuan(daur[0].ke[0]), judul: daur[0].post.title.replace(/\s*\(carousel\)/i, ""), jenis: "Daur ulang", alasan: `Dapat ${daur[0].r.toFixed(1).replace(".", koma())}× median di ${PLATFORM_LABEL[daur[0].post.platform]}, belum pernah diunggah di ${PLATFORM_LABEL[daur[0].ke[0]]}.`, pilar: daur[0].post.topic });
  ide.push({ platform: aPf, format: aFmt, judul: topik ? `${aFmt} ${topik.toLowerCase()}: ide baru` : `${aFmt} andalan`, jenis: "Andalan", alasan: `${aFmt} di ${PLATFORM_LABEL[aPf]} punya median ${(andalan[0]?.r ?? 1).toFixed(1).replace(".", koma())}× views biasanya${topik ? `, topik terkuat ${topik}` : ""}.`, pilar: topik ?? aFmt });
  if (eks[0]) ide.push({ platform: eks[0].platform, format: formatTujuan(eks[0].platform), judul: `Eksperimen: ${eks[0].judul.toLowerCase()}`, jenis: "Eksperimen", alasan: eks[0].hipotesis, pilar: "Eksperimen", jamPaksa: eks[0].jam });
  if (seriJalan[1]) ide.push({ platform: seriJalan[1].platform, format: seriJalan[1].posts.at(-1)!.format, judul: `${seriJalan[1].nama} part ${seriJalan[1].posts.length + 1}`, jenis: "Seri", alasan: `Seri ${seriJalan[1].status.toLowerCase()}, median ${seriJalan[1].medR.toFixed(1).replace(".", koma())}× views biasanya.`, pilar: seriJalan[1].posts.at(-1)!.topic });
  if (daur[1]) ide.push({ platform: daur[1].ke[0], format: formatTujuan(daur[1].ke[0]), judul: daur[1].post.title.replace(/\s*\(carousel\)/i, ""), jenis: "Daur ulang", alasan: `Dapat ${daur[1].r.toFixed(1).replace(".", koma())}× median di ${PLATFORM_LABEL[daur[1].post.platform]}.`, pilar: daur[1].post.topic });
  if (eks[1]) ide.push({ platform: eks[1].platform, format: formatTujuan(eks[1].platform), judul: `Eksperimen: ${eks[1].judul.toLowerCase()}`, jenis: "Eksperimen", alasan: eks[1].hipotesis, pilar: "Eksperimen", jamPaksa: eks[1].jam });
  while (ide.length < n) ide.push({ ...ide[Math.min(2, ide.length - 1)], judul: topik ? `${aFmt} ${topik.toLowerCase()}: sudut lain` : `${aFmt} andalan`, jenis: "Andalan" });
  return pilih.map((date, i) => {
    const d = wd(date);
    return { ...ide[i], date, hari: HARI_PANJANG[d], jam: `${String(ide[i].jamPaksa ?? jamHari(d)).padStart(2, "0")}:00` };
  });
}
