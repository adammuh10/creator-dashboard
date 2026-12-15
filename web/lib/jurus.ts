// Jurus: konten siap dibuat yang disusun dari datamu sendiri. Tiap jurus punya judul konkret,
// alasan berangka yang bisa dicek, brief singkat (hook, isi, ajakan), dan jadwal dari jam terbaikmu.
import { addDays, TODAY } from "./cuan";
import { bestTimes, median, platformsOf, weeklyTarget } from "./data";
import { DS } from "./dataset";
import { compact, num } from "./format";
import { judulDariPencarian } from "./judul";
import { kategoriDari, momenMendatang, sisaHari, sudutNiche } from "./momen";
import type { Periode } from "./periode";
import { PLATFORM_LABEL } from "./platforms";
import { medianPlatform, rasio } from "./rapor";
import { daurUlang, formatTujuan, kunciSeri, polaJudul } from "./strategi";
import type { Format, Platform, PlatformFilter, Post } from "./types";
import { koma } from "./lokal";

export type JenisJurus = "sekuel" | "dicari" | "pindah" | "pemikat" | "komentar" | "tidur" | "momen" | "simpan";
export const LABEL_JURUS: Record<JenisJurus, string> = {
  sekuel: "Lanjutkan pemenang",
  dicari: "Jawab yang dicari",
  pindah: "Bawa ke platform lain",
  pemikat: "Pemikat follower",
  komentar: "Balas komentar jadi video",
  tidur: "Bangunkan topik lama",
  momen: "Siapkan momen",
  simpan: "Konten buat disimpan",
};

export interface Jurus {
  id: string;
  jenis: JenisJurus;
  judul: string;
  opsi: string[]; // judul alternatif
  angka: string; // angka besar di kartu
  angkaKet: string;
  kenapa: string;
  hook: string;
  isi: string[];
  cta: string;
  platform: Platform;
  format: Format;
  pilar?: string;
  sebelum?: string; // harus tayang paling lambat tanggal ini (momen)
  bobot: number;
  dasar?: Post; // postingan yang jadi dasar jurus
}

const x = (r: number) => (r >= 10 ? `${Math.round(r)}×` : `${r.toFixed(1).replace(".", koma())}×`);
const per1k = (a: number, v: number) => (v > 0 ? (a / v) * 1000 : 0);
const satuDesimal = (n: number) => n.toFixed(1).replace(".", koma());
const bersih = (t: string) => t.replace(/\(carousel\)/i, "").replace(/\bpart\s*\d+\b|\(\d+\)/gi, "").replace(/\s+/g, " ").trim();
/** Judul utuh tanpa tagar di ujung (tidak dipotong supaya informasinya tetap lengkap). */
const potong = (t: string, _n?: number) => t.replace(/(\s*#[\p{L}\p{N}_]+)+\s*$/u, "").trim() || t;
const topikDari = (p: Post) => (p.topic && !p.topic.startsWith("#") ? p.topic : bersih(p.title));

/** Kartu jurus untuk minggu ini, paling kuat di atas. Kosong kalau datanya belum cukup. */
export function jurusMingguIni(f: PlatformFilter, periode: Periode[], nicheTeks: string, merek: string[] = []): Jurus[] {
  const med = medianPlatform();
  const pfs = platformsOf(f);
  // postingan endorse (menyebut brand di Cuan/To-do) tidak dijadikan dasar: isinya milik kesepakatan dengan brand
  const brand = merek.map((b) => b.trim().toLowerCase()).filter((b) => b.length > 2);
  const endorse = (p: Post) => brand.some((b) => p.title.toLowerCase().includes(b));
  const semua = DS.posts.filter((p) => pfs.includes(p.platform) && !endorse(p));
  if (semua.length < 3) return [];
  const akhir = DS.days - 1;
  const enamPuluh = semua.filter((p) => p.day >= akhir - 60);
  // kalau jarang unggah 2 bulan terakhir, pakai 20 postingan terakhir supaya tetap ada pembanding
  const baru = enamPuluh.length >= 6 ? enamPuluh : [...semua].sort((a, b) => a.day - b.day).slice(-20);
  const ciri = polaJudul(f);
  const out: Jurus[] = [];
  const dipakai = new Set<string>();
  const judulTopik = (t: string, n = 3) => judulDariPencarian(t, [], ciri, n).map((u) => u.h);

  // 1. Lanjutkan pemenang terbaru
  const juara = [...baru].sort((a, b) => rasio(b, med) - rasio(a, med))[0];
  if (juara && rasio(juara, med) >= 1.5) {
    const r = rasio(juara, med);
    const t = bersih(juara.title);
    const inti = t.replace(/[?!.]+$/, "");
    const next = Number(juara.title.match(/part\s*(\d+)/i)?.[1] ?? 1) + 1;
    out.push({
      id: `sekuel-${juara.id}`,
      jenis: "sekuel",
      judul: /[?!]$/.test(t) ? `Part ${next}: ${t}` : `${t} part ${next}`,
      opsi: [`Yang belum kubahas di "${potong(t, 36)}"`, `${inti}: jawaban pertanyaan kalian`],
      angka: x(r),
      angkaKet: "views biasanya",
      kenapa: `"${potong(juara.title)}" ditonton ${compact(juara.views)} kali, ${x(r)} median ${PLATFORM_LABEL[juara.platform]}-mu. Penonton yang sama masih menunggu lanjutannya.`,
      hook: `Video soal ${t.toLowerCase()} kemarin ditonton ${compact(juara.views)} orang. Ini lanjutannya.`,
      isi: ["Ringkas part sebelumnya dalam 1 kalimat", "Bahas 1–2 hal yang paling banyak ditanya di komentarnya", `Tutup dengan bocoran part ${next + 1}`],
      cta: `Follow biar nggak ketinggalan part ${next + 1}.`,
      platform: juara.platform,
      format: juara.format,
      pilar: topikDari(juara),
      bobot: r * 1.2,
      dasar: juara,
    });
    dipakai.add(juara.id);
  }

  // 2. Jawab yang dicari penonton (kueri TikTok Studio dari screenshot)
  const pTT = periode.filter((p) => p.platform === "tiktok" && p.kueri?.length).sort((a, b) => b.end.localeCompare(a.end))[0];
  if (pTT && pfs.includes("tiktok")) {
    for (const q of pTT.kueri!.slice(0, 2)) {
      const u = judulDariPencarian(q.label, [q.label], ciri, 4).map((v) => v.h);
      if (!u.length) continue;
      const pr = Math.round(q.pct <= 1 ? q.pct * 100 : q.pct);
      if (pr < 1) continue;
      out.push({
        id: `dicari-${q.label}`,
        jenis: "dicari",
        judul: u[0],
        opsi: u.slice(1, 3),
        angka: `${pr}%`,
        angkaKet: "pencarian ke akunmu",
        kenapa: `Orang mengetik "${q.label}" lalu menemukan akunmu: ${pr}% dari pencarian di TikTok Studio (${pTT.days} hari terakhir). Video yang menjawab persis kata itu lebih mudah muncul di hasil Cari.`,
        hook: `Kamu cari "${q.label}"? Ini jawabannya.`,
        isi: [`Ucapkan "${q.label}" di 3 detik pertama dan tulis di teks layar`, "Langsung jawab dengan 3 poin, tanpa intro panjang", `Pakai "${q.label}" di caption`],
        cta: "Simpan biar nggak perlu cari lagi.",
        platform: "tiktok",
        format: "Video",
        pilar: q.label,
        bobot: 2 + pr / 20,
      });
    }
  }

  // 3. Bawa pemenang ke platform yang belum pernah dapat
  const d = daurUlang(f).find((v) => !dipakai.has(v.post.id) && !endorse(v.post));
  if (d) {
    const ke = d.ke[0];
    const ig = ke === "instagram";
    out.push({
      id: `pindah-${d.post.id}-${ke}`,
      jenis: "pindah",
      judul: bersih(d.post.title),
      opsi: [],
      angka: x(d.r),
      angkaKet: `di ${PLATFORM_LABEL[d.post.platform]}`,
      kenapa: `Dapat ${compact(d.post.views)} views (${x(d.r)} biasanya) di ${PLATFORM_LABEL[d.post.platform]}, tapi belum pernah kamu unggah di ${PLATFORM_LABEL[ke]}. Isinya sudah terbukti, tinggal disesuaikan.`,
      hook: "Pakai pembuka yang sama persis: itu yang bikin orang berhenti scroll.",
      isi: ig
        ? ["Ekspor ulang dari draf, tanpa watermark TikTok", "Sampul dengan judul besar supaya rapi di grid", "Caption: ringkas 3 poin + ajakan simpan"]
        : ["Ekspor ulang tanpa watermark Instagram", "Potong intro jadi ≤2 detik", "Pakai suara yang sedang naik di TikTok"],
      cta: ig ? "Simpan dan kirim ke temanmu yang butuh." : "Follow buat versi lengkapnya.",
      platform: ke,
      format: formatTujuan(ke),
      pilar: topikDari(d.post),
      bobot: d.r,
      dasar: d.post,
    });
    dipakai.add(d.post.id);
  }

  // 4. Pemikat follower: topik yang bikin orang follow, bukan cuma nonton
  const adaFol = baru.filter((p) => p.newFollowers > 0 && p.views > 0);
  if (adaFol.length >= 4) {
    const rata = median(adaFol.map((p) => per1k(p.newFollowers, p.views)));
    const top = adaFol.filter((p) => !dipakai.has(p.id)).sort((a, b) => per1k(b.newFollowers, b.views) - per1k(a.newFollowers, a.views))[0];
    const k = top ? per1k(top.newFollowers, top.views) / Math.max(0.01, rata) : 0;
    if (top && k >= 1.5) {
      const t = topikDari(top);
      const j = judulTopik(t, 2);
      out.push({
        id: `pemikat-${top.id}`,
        jenis: "pemikat",
        judul: `${bersih(top.title).replace(/[?!.]+$/, "")}: versi lengkapnya`,
        opsi: j,
        angka: x(k),
        angkaKet: "follow per views",
        kenapa: `"${potong(top.title)}" memberi ${num(top.newFollowers)} followers baru dari ${compact(top.views)} views (${satuDesimal(per1k(top.newFollowers, top.views))} per 1.000 views, ${x(k)} rata-ratamu). Topik ${t.toLowerCase()} bikin orang mau follow.`,
        hook: `Kalau kamu lagi ngurus ${t.toLowerCase()}, tonton sampai habis.`,
        isi: ["Janjikan hasil yang jelas di kalimat pertama", `Isi 3 poin praktis soal ${t.toLowerCase()}`, "Sebut kamu rutin bahas topik ini (alasan untuk follow)"],
        cta: `Follow kalau mau bahasan ${t.toLowerCase()} tiap minggu.`,
        platform: top.platform,
        format: top.format,
        pilar: t,
        bobot: k,
        dasar: top,
      });
      dipakai.add(top.id);
    }
  }

  // 5. Komentar terbanyak jadi video berikutnya
  const adaKom = baru.filter((p) => p.comments > 0 && p.views > 0);
  if (adaKom.length >= 4) {
    const rata = median(adaKom.map((p) => per1k(p.comments, p.views)));
    const top = adaKom.filter((p) => !dipakai.has(p.id)).sort((a, b) => per1k(b.comments, b.views) - per1k(a.comments, a.views))[0];
    const k = top ? per1k(top.comments, top.views) / Math.max(0.01, rata) : 0;
    if (top && k >= 1.6) {
      const t = bersih(top.title);
      out.push({
        id: `komentar-${top.id}`,
        jenis: "komentar",
        judul: `Balas komentar: soal ${potong(t.toLowerCase(), 40)}`,
        opsi: [`Kalian banyak nanya soal ${potong(topikDari(top).toLowerCase(), 30)}, ini jawabanku`, `3 pertanyaan terbanyak di video "${potong(t, 30)}"`],
        angka: x(k),
        angkaKet: "komentar per views",
        kenapa: `"${potong(top.title)}" dapat ${num(top.comments)} komentar (${satuDesimal(per1k(top.comments, top.views))} per 1.000 views, ${x(k)} rata-ratamu). Banyak yang ingin bertanya: jawab dengan video.`,
        hook: "Tempel komentar yang paling banyak disukai di layar, lalu: “Oke, aku jawab.”",
        isi: ["Pilih komentar dengan like terbanyak di video itu", top.platform === "tiktok" ? "Pakai fitur Balas dengan video supaya komentarnya tampil" : "Screenshot komentarnya jadi latar 2 detik pertama", "Jawab singkat, lalu arahkan ke video asalnya"],
        cta: "Tulis pertanyaanmu, aku jawab di video berikutnya.",
        platform: top.platform,
        format: top.platform === "instagram" ? "Reels" : "Video",
        pilar: topikDari(top),
        bobot: k * 0.9,
        dasar: top,
      });
      dipakai.add(top.id);
    }
  }

  // 6. Topik yang dulu kuat tapi sudah lama tidak dibahas
  const perTopik = new Map<string, Post[]>();
  for (const p of semua) {
    const t = topikDari(p);
    if (t) perTopik.set(t, [...(perTopik.get(t) ?? []), p]);
  }
  const tidur = [...perTopik.entries()]
    .map(([t, ps]) => ({ t, ps, r: median(ps.map((p) => rasio(p, med))), jeda: akhir - Math.max(...ps.map((p) => p.day)) }))
    .filter((v) => v.ps.length >= 2 && v.r >= 1.2 && v.jeda >= 21 && !v.ps.some((p) => dipakai.has(p.id)))
    .sort((a, b) => b.r - a.r)[0];
  if (tidur) {
    const j = judulTopik(tidur.t);
    const pf = tidur.ps.at(-1)!.platform;
    out.push({
      id: `tidur-${kunciSeri(tidur.t)}`,
      jenis: "tidur",
      judul: j[0] ?? tidur.t,
      opsi: j.slice(1, 3),
      angka: `${tidur.jeda} hr`,
      angkaKet: "belum dibahas",
      kenapa: `${tidur.ps.length} postingan ${tidur.t.toLowerCase()} rata-rata ${x(tidur.r)} views biasanya, tapi terakhir kamu bahas ${tidur.jeda} hari lalu. Penonton barumu belum pernah melihatnya.`,
      hook: `Aku jarang bahas ini lagi, padahal ini yang paling sering ditanya: ${tidur.t.toLowerCase()}.`,
      isi: ["Ambil sudut baru, jangan ulang video lama", "Masukkan 1 hal yang berubah sejak terakhir kamu bahas", "Sebut video lamamu untuk yang mau lebih dalam"],
      cta: "Mau aku bahas lebih sering? Tulis di komentar.",
      platform: pf,
      format: formatTujuan(pf),
      pilar: tidur.t,
      bobot: tidur.r,
    });
  }

  // 7. Momen terdekat yang memang nyambung dengan niche
  const kat = kategoriDari(nicheTeks);
  if (kat.length) {
    const m = momenMendatang(40)
      .map((v) => ({ v, s: sudutNiche(v, kat) }))
      .find((v) => v.s.length && sisaHari(v.v.tgl) >= 3);
    if (m) {
      const sisa = sisaHari(m.v.tgl);
      const pf = pfs.includes("tiktok") ? "tiktok" : pfs[0];
      out.push({
        id: `momen-${m.v.nama}-${m.v.tgl}`,
        jenis: "momen",
        judul: m.s[0].s,
        opsi: m.s.slice(1, 3).map((v) => v.s),
        angka: `${sisa} hr`,
        angkaKet: `menuju ${m.v.nama}`,
        kenapa: `${m.v.nama}${m.v.kira ? " (tanggal perkiraan)" : ""} tinggal ${sisa} hari. Unggah 2–3 hari sebelumnya supaya sempat naik saat orang mulai mencari.`,
        hook: `${m.v.nama} sebentar lagi. Sebelum kamu ikut-ikutan, tonton ini dulu.`,
        isi: ["Kaitkan momen dengan masalah yang biasa kamu bahas", "Beri 1 hal yang bisa langsung dipraktikkan sebelum harinya", "Sebut tanggalnya di teks layar"],
        cta: "Simpan buat pengingat.",
        platform: pf,
        format: formatTujuan(pf),
        pilar: m.v.nama,
        sebelum: addDays(m.v.tgl, -2),
        bobot: sisa <= 14 ? 2.4 : 1.6,
      });
    }
  }

  // 8. Instagram: konten yang paling banyak disimpan jadi carousel
  const igSimpan = baru.filter((p) => p.platform === "instagram" && p.saves > 0 && p.views > 0);
  if (pfs.includes("instagram") && igSimpan.length >= 4) {
    const rata = median(igSimpan.map((p) => per1k(p.saves, p.views)));
    const top = igSimpan.filter((p) => !dipakai.has(p.id)).sort((a, b) => per1k(b.saves, b.views) - per1k(a.saves, a.views))[0];
    const k = top ? per1k(top.saves, top.views) / Math.max(0.01, rata) : 0;
    if (top && k >= 1.6) {
      const t = topikDari(top);
      out.push({
        id: `simpan-${top.id}`,
        jenis: "simpan",
        judul: `${t}: rangkuman 5 slide`,
        opsi: [`Contekan ${t.toLowerCase()} (simpan dulu)`, `${t} dalam 5 langkah`],
        angka: x(k),
        angkaKet: "disimpan per views",
        kenapa: `"${potong(top.title)}" disimpan ${num(top.saves)} kali (${satuDesimal(per1k(top.saves, top.views))} per 1.000 views, ${x(k)} rata-ratamu). Orang menyimpan contekan, dan simpanan memperpanjang umur postingan.`,
        hook: "Slide 1: janji besar dalam 6 kata, huruf besar.",
        isi: ["Slide 2–4: satu poin per slide, maksimal 15 kata", "Slide 5: ringkasan + contoh nyata", "Caption: ulangi poin dan ajak simpan"],
        cta: "Simpan biar nggak lupa.",
        platform: "instagram",
        format: "Carousel",
        pilar: t,
        bobot: k * 0.9,
        dasar: top,
      });
    }
  }

  return out.sort((a, b) => b.bobot - a.bobot);
}

const hariKe = (iso: string) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = Senin

/** Hari dan jam unggah 7 hari ke depan dari jam terbaikmu, untuk sejumlah jurus teratas. */
export function jadwalJurus(f: PlatformFilter, js: Jurus[]): { j: Jurus; date: string; jam: string }[] {
  const ps = DS.posts.filter((p) => platformsOf(f).includes(p.platform)).slice(-60);
  const bt = bestTimes(ps);
  // jam dari blok yang rata-ratanya paling tinggi sepanjang minggu (lebih stabil daripada per hari)
  const blok = bt.blocks.map((_, b) => {
    const v = bt.grid.map((r) => r[b]).filter((y) => y > 0);
    return v.length >= 2 ? v.reduce((a, y) => a + y, 0) / v.length : 0;
  });
  const bi = blok.reduce((m, v, i) => (v > blok[m] ? i : m), 0);
  const jam = blok[bi] > 0 ? `${bt.blocks[bi].slice(0, 2)}:00` : "19:00";
  const n = Math.min(js.length, Math.max(3, weeklyTarget(f)));
  const slot = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i + 1))
    .map((date) => ({ date, s: Math.max(...bt.grid[hariKe(date)]) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((v) => v.date)
    .sort();
  // beragam dulu: satu jurus per jenis, sisanya menyusul
  const urut = [...js.filter((j, i) => js.findIndex((y) => y.jenis === j.jenis) === i), ...js.filter((j, i) => js.findIndex((y) => y.jenis === j.jenis) !== i)];
  const out: { j: Jurus; date: string; jam: string }[] = [];
  for (const j of urut.slice(0, n)) {
    const bisa = slot.filter((d) => !j.sebelum || d <= j.sebelum);
    const date = j.sebelum ? bisa.at(-1) ?? (j.sebelum > TODAY ? j.sebelum : addDays(TODAY, 1)) : bisa[0];
    if (!date) continue;
    slot.splice(slot.indexOf(date), slot.includes(date) ? 1 : 0);
    out.push({ j, date, jam });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Kebiasaan yang di datamu justru menurunkan views. Hanya yang punya cukup contoh. */
export function hindari(f: PlatformFilter): { judul: string; ket: string; r: number }[] {
  const med = medianPlatform();
  const ps = DS.posts.filter((p) => platformsOf(f).includes(p.platform));
  const out: { judul: string; ket: string; r: number }[] = [];
  for (const c of polaJudul(f))
    if (c.lift > 0 && c.lift <= 0.85) out.push({ judul: c.khas ? `Judul dengan kata “${c.khas}”` : `Judul ${c.nama.toLowerCase()}`, ket: `${c.n} postingan dengan ciri ini dapat ${x(c.dengan)} median, yang tanpa ${x(c.tanpa)}.`, r: c.lift });
  const vid = ps.filter((p) => p.durationSec);
  const panjang = vid.filter((p) => p.durationSec! > 60);
  const pendek = vid.filter((p) => p.durationSec! <= 60);
  if (panjang.length >= 3 && pendek.length >= 3) {
    const a = median(panjang.map((p) => rasio(p, med)));
    const b = median(pendek.map((p) => rasio(p, med)));
    if (b > 0 && a / b <= 0.8) out.push({ judul: "Video lebih dari 60 detik", ket: `${panjang.length} video panjang dapat ${x(a)} median, yang ≤60 detik ${x(b)}.`, r: a / b });
  }
  const blok = ["06–09", "09–12", "12–15", "15–18", "18–21", "21–24"];
  const perBlok = blok.map((l, i) => ({ l, ps: ps.filter((p) => Math.min(5, Math.max(0, Math.floor((p.hour - 6) / 3))) === i) }));
  const rBlok = perBlok.filter((v) => v.ps.length >= 3).map((v) => ({ ...v, r: median(v.ps.map((p) => rasio(p, med))) }));
  const lain = median(ps.map((p) => rasio(p, med)));
  const buruk = [...rBlok].sort((a, b) => a.r - b.r)[0];
  if (buruk && lain > 0 && buruk.r / lain <= 0.8) out.push({ judul: `Unggah jam ${buruk.l}`, ket: `${buruk.ps.length} postingan di jam ini dapat ${x(buruk.r)} median, rata-rata semua jam ${x(lain)}.`, r: buruk.r / lain });
  return out.sort((a, b) => a.r - b.r).slice(0, 3);
}
