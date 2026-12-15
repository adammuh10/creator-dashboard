// Mesin "Saran minggu ini": aturan yang membaca data impor dan
// menghasilkan saran dengan bukti angka. Nanti kalimatnya bisa dipoles AI,
// tapi angka dan logikanya tetap dari sini supaya bisa dicek.
import { DS } from "./dataset";
import { banding, bestTimes, consistency, engagement, platformsOf, postsIn, sum, totals, weeklyTarget } from "./data";
import { HARI_PANJANG, compact, delta, pct } from "./format";
import { PLATFORM_LABEL } from "./platforms";
import type { PlatformFilter, Post } from "./types";
import { koma } from "./lokal";

export type Kategori = "Waktu" | "Format" | "Hook" | "Topik" | "Audiens" | "Pertumbuhan" | "Konsistensi";

export interface Saran {
  id: string;
  kategori: Kategori;
  dampak: "Tinggi" | "Sedang";
  judul: string;
  alasan: string;
  aksi: string;
  bukti: { label: string; nilai: string }[];
  skor: number;
}

const avg = (arr: Post[], fn: (p: Post) => number) => (arr.length ? sum(arr, fn) / arr.length : 0);
/** Total sesuatu per 1.000 views (ditimbang views, jadi satu video viral tidak mendominasi rasio). */
const per1000 = (arr: Post[], fn: (p: Post) => number) => (sum(arr, fn) / Math.max(1, sum(arr, (p) => p.views))) * 1000;

/** Dasar perhitungan saran: postingan 90 hari terakhir, atau 30 postingan terakhir kalau terlalu sedikit. */
export function saranBasis(f: PlatformFilter) {
  const p90 = postsIn(90, f);
  if (p90.length >= 5) return { posts: p90, all: false };
  return { posts: DS.posts.filter((p) => platformsOf(f).includes(p.platform)).slice(-30), all: true };
}

export function saranMingguIni(f: PlatformFilter): Saran[] {
  const basis = saranBasis(f);
  const posts = basis.posts;
  const recent = basis.all ? posts.slice(-10) : postsIn(30, f);
  const out: Saran[] = [];
  if (posts.length < 3) return out; // butuh minimal beberapa postingan untuk menarik pola
  const baseViews = avg(posts, (p) => p.views);

  // 1. Waktu terbaik dan terburuk
  const bt = bestTimes(posts);
  const hari = HARI_PANJANG[bt.best.d];
  const blok = bt.blocks[bt.best.b];
  const kali = bt.best.v / baseViews;
  if (kali > 1.2)
    out.push({
      id: "waktu",
      kategori: "Waktu",
      dampak: kali > 1.6 ? "Tinggi" : "Sedang",
      judul: `Posting ${hari} jam ${blok.replace("–", ".00–")}.00`,
      alasan: `Postingan di slot ini rata-rata ${kali.toFixed(1).replace(".", koma())}× views biasanya.`,
      aksi: `Taruh 2 konten terkuat minggu ini di ${hari} malam.`,
      bukti: [
        { label: "Rata-rata di slot ini", nilai: compact(bt.best.v) },
        { label: "Rata-rata semua postingan", nilai: compact(baseViews) },
      ],
      skor: kali * 10,
    });

  // 2. Durasi video
  const vids = posts.filter((p) => p.durationSec && p.format !== "Video panjang");
  const short = vids.filter((p) => p.durationSec! <= 45);
  const long = vids.filter((p) => p.durationSec! > 60);
  if (short.length >= 3 && long.length >= 3) {
    const s = avg(short, (p) => p.views);
    const l = avg(long, (p) => p.views);
    const drop = 1 - l / s;
    if (drop > 0.2)
      out.push({
        id: "durasi",
        kategori: "Format",
        dampak: drop > 0.4 ? "Tinggi" : "Sedang",
        judul: "Potong video jadi ≤ 45 detik",
        alasan: `Video di atas 60 detik rata-rata views-nya ${pct(drop, 0)} lebih rendah dari video ≤ 45 detik.`,
        aksi: "Pecah video panjang jadi 2 part, buang intro sebelum detik ke-2.",
        bukti: [
          { label: `≤ 45 dtk (${short.length} video)`, nilai: `${compact(s)} views` },
          { label: `> 60 dtk (${long.length} video)`, nilai: `${compact(l)} views` },
        ],
        skor: drop * 30,
      });
  }

  // 3. Hook di caption: pertanyaan memancing komentar
  const tanya = posts.filter((p) => p.views > 0 && p.title.includes("?"));
  const biasa = posts.filter((p) => p.views > 0 && !p.title.includes("?"));
  if (tanya.length >= 3 && biasa.length >= 3) {
    const kt = per1000(tanya, (p) => p.comments);
    const kb = per1000(biasa, (p) => p.comments);
    if (kb > 0 && kt / kb >= 1.3)
      out.push({
        id: "tanya",
        kategori: "Hook",
        dampak: kt / kb >= 2 ? "Tinggi" : "Sedang",
        judul: "Tutup caption dengan pertanyaan",
        alasan: `Postingan yang caption-nya bertanya dapat ${(kt / kb).toFixed(1).replace(".", koma())}× komentar per views. Komentar membuat video terus didorong.`,
        aksi: "Akhiri 3 caption minggu ini dengan pertanyaan yang gampang dijawab, misalnya \"kamu tim yang mana?\"",
        bukti: [
          { label: `Caption bertanya (${tanya.length} post)`, nilai: `${kt.toFixed(1).replace(".", koma())} komentar / 1.000 views` },
          { label: `Caption lain (${biasa.length} post)`, nilai: `${kb.toFixed(1).replace(".", koma())} komentar / 1.000 views` },
        ],
        skor: (kt / kb) * 7,
      });
  }

  // 4. Momentum: postingan yang meledak 14 hari terakhir
  const last14 = postsIn(30, f).filter((p) => p.day >= DS.days - 14);
  const star = [...last14].sort((a, b) => b.views / baseViews - a.views / baseViews)[0];
  if (star && star.views > baseViews * 1.8)
    out.push({
      id: "momentum",
      kategori: "Pertumbuhan",
      dampak: "Tinggi",
      judul: `Buat lanjutan "${star.title}"`,
      alasan: `Dapat ${compact(star.views)} views, ${(star.views / baseViews).toFixed(1).replace(".", koma())}× rata-rata. Penonton masih mencari topik ini.`,
      aksi: "Unggah part berikutnya dalam 3 hari, sebut part sebelumnya di awal.",
      bukti: [
        { label: "Share", nilai: compact(star.shares) },
        { label: "Komentar", nilai: compact(star.comments) },
      ],
      skor: 40,
    });

  // 5. Topik yang disimpan dan dibagikan
  const byTopic = new Map<string, Post[]>();
  for (const p of posts) byTopic.set(p.topic, [...(byTopic.get(p.topic) ?? []), p]);
  const topics = [...byTopic.entries()]
    .filter(([, ps]) => ps.length >= 3)
    .map(([t, ps]) => ({ t, ps, v: avg(ps, (p) => p.views), sv: per1000(ps, (p) => p.shares) }))
    .sort((a, b) => b.v - a.v);
  if (topics.length >= 2) {
    const best = topics[0];
    const worst = topics.at(-1)!;
    const palingDibagi = [...topics].sort((a, b) => b.sv - a.sv)[0] === best;
    out.push({
      id: "topik",
      kategori: "Topik",
      dampak: "Sedang",
      judul: `Jadikan "${best.t}" seri mingguan`,
      alasan: `Topik ini rata-rata ${compact(best.v)} views${palingDibagi ? ` dan paling sering dibagikan (${best.sv.toFixed(1).replace(".", koma())} per 1.000 views)` : ""}. "${worst.t}" paling rendah (${compact(worst.v)}).`,
      aksi: `Kurangi "${worst.t}", ganti dengan 1 konten ${best.t} per minggu.`,
      bukti: topics.slice(0, 3).map((x) => ({ label: `${x.t} (${x.ps.length} post)`, nilai: `${compact(x.v)} views` })),
      skor: (best.v / baseViews) * 9,
    });
  }

  // 6. Carousel untuk disimpan (Instagram)
  if (platformsOf(f).includes("instagram")) {
    const ig = posts.filter((p) => p.platform === "instagram");
    const car = ig.filter((p) => p.format === "Carousel");
    const reels = ig.filter((p) => p.format === "Reels");
    if (car.length >= 2 && reels.length >= 2) {
      const sc = per1000(car, (p) => p.saves) / 1000;
      const sr = per1000(reels, (p) => p.saves) / 1000;
      if (sr > 0 && sc > sr * 1.5)
        out.push({
          id: "carousel",
          kategori: "Format",
          dampak: "Sedang",
          judul: "Ubah tips jadi carousel di Instagram",
          alasan: `Carousel disimpan ${(sc / sr).toFixed(1).replace(".", koma())}× lebih sering dari Reels. Simpanan membuat konten muncul lagi di Explore.`,
          aksi: "Ringkas video tips terbaik jadi carousel 5 slide.",
          bukti: [
            { label: "Simpan per views, carousel", nilai: pct(sc) },
            { label: "Simpan per views, Reels", nilai: pct(sr) },
          ],
          skor: 14,
        });
    }
  }

  // 7. Views dari yang belum follow
  const withShare = recent.filter((p) => p.followersShare !== undefined);
  const nonFol = withShare.length ? 1 - avg(withShare, (p) => p.followersShare!) : null;
  const t = totals(30, f);
  const folRate = t.views ? t.follows / t.views : 0;
  if (nonFol !== null && t.views > 0) out.push({
    id: "nonfollower",
    kategori: "Pertumbuhan",
    dampak: folRate < 0.006 ? "Tinggi" : "Sedang",
    judul: "Ajak penonton baru untuk follow",
    alasan: `${pct(nonFol ?? 0, 0)} views datang dari yang belum follow, tapi baru ${pct(folRate, 2)} yang jadi followers.`,
    aksi: 'Tutup video dengan alasan follow: "part 2 besok jam 7 malam".',
    bukti: [
      { label: "Views 30 hari", nilai: compact(t.views) },
      { label: "Followers baru 30 hari", nilai: compact(t.follows) },
    ],
    skor: 12,
  });

  // 8. Audiens
  const ps = platformsOf(f);
  const main = DS.audience[ps.length === 1 ? ps[0] : (ps.find((p) => DS.audience[p]) ?? ps[0])];
  const topAge = main?.age?.length ? [...main.age].sort((a, b) => b.pct - a.pct)[0] : null;
  const topCity = main?.cities?.[0];
  if (main && topAge && topCity && main.gender?.length) out.push({
    id: "audiens",
    kategori: "Audiens",
    dampak: "Sedang",
    judul: `Bicara ke ${topAge.label} tahun di ${topCity.label}`,
    alasan: `${pct(topAge.pct, 0)} penonton berumur ${topAge.label}, ${pct(topCity.pct, 0)} dari ${topCity.label}. ${pct(main.gender[0].pct, 0)} ${main.gender[0].label.toLowerCase()}.`,
    aksi: "Pakai harga terjangkau, contoh situasi kampus/kerja pertama, dan sebut toko yang mudah dijangkau.",
    bukti: main.age.slice(0, 3).map((a) => ({ label: `Umur ${a.label}`, nilai: pct(a.pct, 0) })),
    skor: 8,
  });

  // 9. Konsistensi
  const target = weeklyTarget(f);
  const c = consistency(f, 4, target);
  if (c.rate < 1)
    out.push({
      id: "konsistensi",
      kategori: "Konsistensi",
      dampak: c.rate < 0.5 ? "Tinggi" : "Sedang",
      judul: `Capai ${target} post minggu ini`,
      alasan: `${c.hit} dari 4 minggu terakhir mencapai target. Minggu terakhir: ${c.weeks.at(-1)!.posts} post.`,
      aksi: "Rekam 3 konten sekaligus di hari Minggu, jadwalkan sepanjang minggu.",
      bukti: c.weeks.map((w) => ({ label: `Minggu ${w.week}`, nilai: `${w.posts} post` })),
      skor: (1 - c.rate) * 20,
    });

  // 10. Durasi tonton YouTube / CTR
  if (ps.includes("youtube")) {
    const yt = posts.filter((p) => p.platform === "youtube" && p.ctr);
    const lowCtr = yt.filter((p) => p.ctr! < 0.045);
    if (lowCtr.length)
      out.push({
        id: "ctr",
        kategori: "Format",
        dampak: "Sedang",
        judul: "Perbaiki thumbnail YouTube",
        alasan: `${lowCtr.length} video punya CTR di bawah 4,5%. Rata-rata channel ${pct(avg(yt, (p) => p.ctr!))}.`,
        aksi: "Pakai wajah + 3 kata besar; uji ulang thumbnail video dengan CTR terendah.",
        bukti: lowCtr.slice(0, 2).map((p) => ({ label: p.title, nilai: `CTR ${pct(p.ctr!)}` })),
        skor: 7,
      });
  }

  // 11. Story (Instagram)
  if (ps.includes("instagram") && DS.stories.length) {
    const st = DS.stories;
    const exit = sum(st, (s) => s.exits) / sum(st, (s) => s.views);
    const sticker = st.filter((s) => s.stickerTaps > 0);
    out.push({
      id: "story",
      kategori: "Audiens",
      dampak: "Sedang",
      judul: "Pakai stiker polling di Story",
      alasan: `Story dengan stiker dapat interaksi lebih tinggi; rata-rata ${pct(exit, 0)} penonton keluar di tengah Story.`,
      aksi: "Tambah 1 polling atau kuis di 3 Story minggu ini.",
      bukti: [
        { label: "Story dengan stiker", nilai: `${sticker.length} dari ${st.length}` },
        { label: "Rata-rata tap stiker", nilai: compact(sum(sticker, (s) => s.stickerTaps) / Math.max(1, sticker.length)) },
      ],
      skor: 6,
    });
  }

  return out.sort((a, b) => b.skor - a.skor);
}

export function ringkasanMinggu(f: PlatformFilter) {
  const cur = totals(7, f);
  const prev = totals(7, f, 1);
  // perubahan hanya kalau kedua minggu punya views dari sumber yang sama dan lengkap
  const d = banding(cur.views, prev.views, cur.cov.views, prev.cov.views);
  const posts = postsIn(7, f);
  const best = [...posts].sort((a, b) => b.views - a.views)[0];
  const er = posts.length ? avg(posts, engagement) : 0;
  if (cur.cov.views.status === "perkiraan") {
    const total = sum(posts, (p) => p.views);
    if (posts.length) return { cur, prev, d, best, kalimat: `${posts.length} postingan baru minggu ini dengan total ${compact(total)} views. Terbanyak: "${best!.title}".`, er };
    return {
      cur, prev, d: undefined, best, er,
      kalimat: "Belum ada postingan baru dalam 7 hari terakhir.",
      sub:
        f === "instagram"
          ? "Views per hari Instagram belum masuk. Tekan Sinkronkan di Impor kalau akunnya sudah terhubung, atau upload screenshot Insight → 7 hari terakhir."
          : "Impor file Overview dari TikTok Studio untuk melihat views per hari.",
    };
  }
  if (cur.cov.views.status === "kosong") {
    const akhir = cur.cov.views.catatan.map((c) => c.match(/^(.+?):.*– ([^)]+)\)/)).find(Boolean);
    return {
      cur, prev, d: undefined, best, er,
      kalimat: "Angka views minggu ini belum ada.",
      sub: `${akhir ? `Data ${akhir[1]} terakhir sampai ${akhir[2]}. ` : ""}Upload file Overview terbaru supaya minggu ini terisi.`,
    };
  }
  const arah = (d ?? 0) >= 0 ? "naik" : "turun";
  const kalimat =
    d === undefined
      ? `${compact(cur.views)} views tercatat minggu ini${cur.cov.views.status === "sebagian" ? ` (${cur.cov.views.singkat?.toLowerCase()})` : ""}${best ? `, paling banyak dari "${best.title}"` : ""}.`
      : best
        ? `Views ${arah} ${pct(Math.abs(d), 0)} dari minggu lalu, paling banyak dari "${best.title}" (${PLATFORM_LABEL[best.platform]}).`
        : `Views ${arah} ${pct(Math.abs(d), 0)} dari minggu lalu.`;
  return { cur, prev, d, best, kalimat, er };
}

