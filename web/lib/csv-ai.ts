// Baca screenshot insight lewat AI milik pengguna (ChatGPT / Gemini / Claude): pengguna menyalin perintah,
// melampirkan screenshot di AI-nya, lalu menempel balasan CSV di sini. Hasilnya diubah ke Ekstrak yang sama
// dengan jalur lama, jadi layar cek (periode berbukti, platform, angka kembar) tetap berlaku.
import { AKUN, type AkunKey } from "./periode";
import { dariTeksAI, rapikan, type Ekstrak } from "./screenshot";

export const KOLOM = ["ss", "platform", "halaman", "bagian", "label", "nilai", "satuan", "judul", "tanggal"] as const;

const CONTOH = `ss,platform,halaman,bagian,label,nilai,satuan,judul,tanggal
1,instagram,akun,info,periode_hari,30,,,
1,instagram,akun,info,mulai,2026-11-10,,,
1,instagram,akun,info,selesai,2026-12-09,,,
1,instagram,akun,info,teks_tanggal,"30 hari terakhir | 10 Nov - 9 Des",,,
1,instagram,akun,info,teks_layar,"Dasbor profesional | Ringkasan | Pengikut dan bukan pengikut | Berdasarkan jenis konten",,,
1,instagram,akun,akun,views,160777,angka,,
1,instagram,akun,akun,viewers,11200,singkat,,
1,instagram,akun,akun,followerViews,45.3,persen,,
1,instagram,akun,akun,nonFollowerViews,54.7,persen,,
1,instagram,akun,views_per_jenis,Reels,85.2,persen,,
1,instagram,akun,views_per_jenis,Postingan,14.8,persen,,
2,instagram,pengikut,info,periode_hari,30,,,
2,instagram,pengikut,info,teks_tanggal,"30 hari terakhir",,,
2,instagram,pengikut,info,teks_layar,"Pengikut | Kota teratas | Rentang usia | Gender",,,
2,instagram,pengikut,akun,followers,35650,angka,,
2,instagram,pengikut,akun,netFollowers,-292,angka,,
2,instagram,pengikut,akun,follows,251,angka,,
2,instagram,pengikut,akun,unfollows,543,angka,,
2,instagram,pengikut,gender,Perempuan,55.1,persen,,
2,instagram,pengikut,gender,Laki-laki,44.9,persen,,
2,instagram,pengikut,umur,18-24,28.9,persen,,
2,instagram,pengikut,kota,Jakarta,7.6,persen,,
3,tiktok,akun,info,periode_hari,7,,,
3,tiktok,akun,info,teks_tanggal,"7 hari | 3 Des - 9 Des",,,
3,tiktok,akun,info,teks_layar,"Analisis | Ikhtisar | Konten | Penonton | Pengikut | LIVE",,,
3,tiktok,akun,akun,views,48300,singkat,,
3,tiktok,akun,akun,likes,3100,singkat,,
3,tiktok,akun,akun,profileVisits,812,angka,,
4,tiktok,postingan,info,teks_layar,"Analisis | Ikhtisar | Konten | Penonton | Pengikut",,,
4,tiktok,postingan,postingan,views,12400,singkat,"Cara edit transisi pakai",2026-12-02
4,tiktok,postingan,postingan,likes,903,angka,"Cara edit transisi pakai",2026-12-02`;

/** Perintah untuk ChatGPT / Gemini / Claude versi gratis. Periode dibaca dulu, satuan (persen vs angka) diperjelas. */
export function perintahCSV(today: string) {
  return `Kamu membantu membaca screenshot insight TikTok Studio dan Instagram untuk Creator Dashboard. Hari ini ${today}. Aku melampirkan satu atau beberapa screenshot. Baca SETIAP screenshot sendiri-sendiri, sesuai urutan lampiran.

LANGKAH 1: BACA PERIODENYA DULU (paling penting)
Sebelum menyalin angka apa pun dari sebuah screenshot, cari periodenya di screenshot ITU:
- pilihan rentang: "7 hari", "28 hari", "30 hari terakhir", "Last 60 days", dll.
- tanggal yang tertulis: "10 Nov - 9 Des", "Nov 10 – Dec 9".
- teks pembanding: "vs. 9 Nov" artinya periode SEBELUMNYA berakhir 9 Nov, jadi periode ini mulai 10 Nov.
- label sumbu grafik: tanggal pertama dan terakhir.
Tulis sebagai baris info: periode_hari (angka hari), mulai dan selesai (YYYY-MM-DD; tanggal tanpa tahun = tanggal terdekat yang TIDAK lewat dari hari ini), dan teks_tanggal (SEMUA tulisan tanggal di layar, persis seperti tertulis, dipisah " | ").
Tiap screenshot punya periodenya sendiri. JANGAN memakai periode dari screenshot lain. Kalau tanggalnya tidak terlihat, kosongkan mulai dan selesai. Daftar postingan dan analitik satu video tidak perlu periode.

LANGKAH 2: KENALI PLATFORM DAN HALAMAN
- TikTok Studio: judul "Analisis", tab "Ikhtisar · Konten · Penonton · Pengikut · LIVE".
- Instagram: "Dasbor profesional", "Akun yang dijangkau", "Pengikut dan bukan pengikut", "Berdasarkan jenis konten".
Kolom halaman: akun (Ikhtisar / ringkasan views dan interaksi), pengikut, penonton, postingan (daftar konten), video (analitik satu postingan).
TikTok: lihat tab yang AKTIF (bergaris bawah / tebal). Tab Penonton = orang yang MENONTON (Total penonton, Penonton baru, gender/usia/lokasi penonton): halaman penonton. Tab Pengikut = followers: halaman pengikut. Jangan tertukar.
Tulis juga baris info teks_layar: judul halaman dan semua nama tab atau judul bagian yang terlihat, persis seperti tertulis, dipisah " | ".

LANGKAH 3: SALIN ANGKANYA DAN TANDAI SATUANNYA
- satuan persen: di layar ada tanda %. Tulis 0-100 (55,1% jadi 55.1).
- satuan angka: angka ditulis utuh (16.115 jadi 16115).
- satuan singkat: angka disingkat di layar (11,2 rb jadi 11200; 4,4K jadi 4400; 1,2 jt jadi 1200000).
Instagram: gender, umur, kota, negara, "Pengikut dan bukan pengikut", dan "Berdasarkan jenis konten" biasanya PERSEN. Total views, akun yang dijangkau, interaksi, kunjungan profil, dan followers berupa ANGKA.
TikTok: angka di Ikhtisar (views, suka, komentar, bagikan, penonton) berupa ANGKA dan sering disingkat (rb, jt). Gender, umur, lokasi, sumber lalu lintas, dan kueri pencarian berupa PERSEN.
Jangan menebak angka yang tidak terlihat, jangan menghitung, dan jangan menjumlah sendiri.

FORMAT BALASAN
Balas HANYA dengan CSV di dalam satu blok kode, tanpa penjelasan. Baris pertama harus persis:
${KOLOM.join(",")}
- ss: nomor screenshot (1, 2, 3, ...) sesuai urutan lampiran.
- platform: tiktok atau instagram.
- Pisahkan kolom dengan koma. Kalau isi kolom mengandung koma, apit dengan tanda kutip.
- Desimal pakai titik, tanpa pemisah ribuan. Angka minus pakai tanda "-".
- Kolom judul dan tanggal hanya diisi untuk bagian postingan dan video.

ISI KOLOM bagian DAN label
- info: periode_hari, mulai, selesai, teks_tanggal, teks_layar, kota_dari (khusus TikTok: negara yang daftar kotanya sedang ditampilkan), hari_aktif (senin..minggu, kalau grafik jam aktif untuk satu hari), zona_waktu (mis. GMT+7).
- akun: followers (total sekarang), netFollowers (perubahan bersih, boleh minus), follows (mulai mengikuti), unfollows (berhenti mengikuti, angka positif), views, viewers (penonton unik / akun yang dijangkau), newViewers (penonton baru), followerViews (views dari pengikut), nonFollowerViews (views dari bukan pengikut), interactions (total interaksi), profileVisits (kunjungan profil), linkTaps (ketukan tautan di bio), likes, comments, shares (dibagikan / dikirim), saves (disimpan / favorit), reposts, replies (balasan story).
- views_per_jenis dan interaksi_per_jenis: label Reels, Postingan, Story, Live, atau Video.
- gender: label Perempuan, Laki-laki, atau Lainnya.
- umur: label seperti di layar (18-24, 25-34, 65+).
- negara dan kota: nama tempat, pakai bahasa Indonesia kalau umum (Indonesia, Malaysia, Amerika Serikat).
- jam_aktif: satu baris per batang grafik jam aktif, urut kiri ke kanan; label = jam di bawah batang, nilai = tinggi batang dibanding batang tertinggi (0 sampai 1).
- sumber_trafik dan kueri: label seperti di layar, nilai persen.
- postingan: satu baris per angka; label = views, likes, comments, shares, atau saves; judul = awal caption seperti di layar; tanggal = tanggal posting YYYY-MM-DD.
- video: label = views, likes, comments, shares, saves, reach, profileVisits, newFollowers, avgWatchSec (detik), completionPct (persen ditonton sampai habis), atau durationSec (detik); isi judul dan tanggal.

CONTOH BENTUK (angkanya hanya contoh):
\`\`\`csv
${CONTOH}
\`\`\``;
}

/* ---------- pembaca CSV ---------- */

function barisCSV(teks: string, pisah: string): string[][] {
  const out: string[][] = [];
  let baris: string[] = [];
  let sel = "";
  let kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) {
      if (c === '"' && teks[i + 1] === '"') {
        sel += '"';
        i++;
      } else if (c === '"') kutip = false;
      else sel += c;
    } else if (c === '"' && !sel.trim()) {
      kutip = true;
      sel = "";
    } else if (c === pisah) {
      baris.push(sel.trim());
      sel = "";
    } else if (c === "\n") {
      baris.push(sel.trim());
      out.push(baris);
      baris = [];
      sel = "";
    } else if (c !== "\r") sel += c;
  }
  baris.push(sel.trim());
  out.push(baris);
  return out.filter((b) => b.some((x) => x !== ""));
}

// angka dari CSV: "12.5", "16115", "-292", juga "12,5" atau "16.115" kalau AI lupa aturan
function angka(v: string | undefined): number | null {
  if (!v) return null;
  let t = v.replace(/[%\s+]/g, "");
  const kali = /(rb|k)$/i.test(t) ? 1e3 : /(jt|m)$/i.test(t) ? 1e6 : 1;
  t = t.replace(/(rb|k|jt|m)$/i, "");
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(t) && kali === 1) t = t.replace(/[.,]/g, "");
  t = t.replace(",", ".");
  return t && isFinite(+t) ? +t * kali : null;
}

const KUNCI_AKUN = new Map((Object.keys(AKUN) as AkunKey[]).map((k) => [k.toLowerCase(), k]));
// nama lain yang kadang dipakai AI
for (const [a, k] of [["net_followers", "netFollowers"], ["follower_views", "followerViews"], ["non_follower_views", "nonFollowerViews"], ["nonfollowersviews", "nonFollowerViews"], ["profile_visits", "profileVisits"], ["link_taps", "linkTaps"], ["new_viewers", "newViewers"], ["reach", "viewers"]] as const) KUNCI_AKUN.set(a, k);

const JENIS: Record<string, string> = { reels: "Reels", reel: "Reels", postingan: "Posts", posts: "Posts", post: "Posts", foto: "Posts", carousel: "Posts", story: "Stories", stories: "Stories", cerita: "Stories", live: "Live", video: "Videos", videos: "Videos" };
const BAGIAN_LAIN: Record<string, string> = {
  usia: "umur", age: "umur", jenis_kelamin: "gender", lokasi: "negara", wilayah: "negara", "negara/wilayah": "negara", negara_wilayah: "negara",
  country: "negara", countries: "negara", city: "kota", cities: "kota", kota_teratas: "kota", negara_teratas: "negara",
};
const HALAMAN: Record<string, Ekstrak["kind"]> = { akun: "account", ikhtisar: "account", ringkasan: "account", pengikut: "followers", penonton: "viewers", postingan: "posts", konten: "posts", video: "video" };
const HARI: Record<string, string> = { senin: "mon", selasa: "tue", rabu: "wed", kamis: "thu", jumat: "fri", "jum'at": "fri", sabtu: "sat", minggu: "sun" };
const pisahTeks = (s?: string) => (s ? s.split("|").map((x) => x.trim()).filter(Boolean) : []);

/** Ubah balasan CSV dari AI pengguna jadi daftar Ekstrak (rentangnya belum ditentukan). JSON lama tetap diterima. */
export function dariCSV(teks: string): Ekstrak[] {
  const t = teks.replace(/```[a-z]*\n?/gi, "").replace(/```/g, "");
  const baris0 = t.split(/\r?\n/);
  const iKepala = baris0.findIndex((b) => /(^|[,;\t])\s*"?ss"?\s*[,;\t]/i.test(b) && /bagian/i.test(b) && /label/i.test(b));
  if (iKepala < 0) {
    if (/[[{]/.test(t)) return dariTeksAI(t);
    throw new Error("Tidak ada tabel CSV di teks ini. Salin seluruh balasan AI, termasuk baris pertama ss,platform,halaman,…");
  }
  const kepalaTeks = baris0[iKepala];
  const pisah = kepalaTeks.includes(";") && !kepalaTeks.includes(",") ? ";" : kepalaTeks.includes("\t") && !kepalaTeks.includes(",") ? "\t" : ",";
  const semua = barisCSV(baris0.slice(iKepala).join("\n"), pisah);
  const kepala = semua[0].map((h) => h.toLowerCase().replace(/"/g, "").trim());
  const kol = (b: string[], k: string) => {
    const i = kepala.indexOf(k);
    return i >= 0 ? (b[i] ?? "").trim() : "";
  };
  const isi = semua.slice(1).filter((b) => kol(b, "bagian") && kol(b, "label"));
  if (!isi.length) throw new Error("Tabelnya kosong. Pastikan AI membaca screenshot-nya, lalu salin ulang balasannya.");

  const grup = new Map<number, string[][]>();
  for (const b of isi) {
    const n = angka(kol(b, "ss")) ?? 1;
    grup.set(n, [...(grup.get(n) ?? []), b]);
  }

  return [...grup.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([n, rows]) => {
      const info: Record<string, string> = {};
      const akun: Record<string, number> = {};
      const persenAkun: Record<string, number> = {};
      const rounded: string[] = [];
      const tipeV: { label: string; v: number; persen: boolean }[] = [];
      const tipeI: { label: string; v: number; persen: boolean }[] = [];
      const bagi: Record<"gender" | "age" | "countries" | "cities" | "trafficSources" | "searchQueries", { label: string; v: number; persen: boolean }[]> = { gender: [], age: [], countries: [], cities: [], trafficSources: [], searchQueries: [] };
      const jam: number[] = [];
      const posts = new Map<string, Record<string, unknown>>();
      const video: Record<string, unknown> = {};
      let newViewersPct: number | null = null;
      const platform = (rows.map((b) => kol(b, "platform").toLowerCase()).find(Boolean) ?? "").replace(/[^a-z]/g, "");
      const halaman = rows.map((b) => kol(b, "halaman").toLowerCase()).find(Boolean) ?? "";

      for (const b of rows) {
        const b0 = kol(b, "bagian").toLowerCase().replace(/\s+/g, "_");
        // nama bagian yang sering ditulis AI dengan kata lain (judul bagian di layar TikTok: Usia, Lokasi, Negara/wilayah)
        const bagian = BAGIAN_LAIN[b0] ?? b0;
        const label = kol(b, "label");
        const mentah = kol(b, "nilai");
        const satuan = kol(b, "satuan").toLowerCase();
        const persen = satuan.startsWith("persen") || satuan === "%" || /%\s*$/.test(mentah);
        const v = angka(mentah);
        if (bagian === "info") {
          info[label.toLowerCase()] = mentah;
          continue;
        }
        if (v === null) continue;
        if (bagian === "akun") {
          const k = KUNCI_AKUN.get(label.toLowerCase().replace(/\s+/g, ""));
          if (!k) continue;
          if (k === "newViewers" && persen) newViewersPct = v;
          else if (persen) persenAkun[k] = v;
          else {
            akun[k] = k === "unfollows" ? Math.abs(v) : v;
            if (satuan.startsWith("singkat")) rounded.push(k);
          }
        } else if (bagian === "views_per_jenis" || bagian === "interaksi_per_jenis") {
          const lb = JENIS[label.toLowerCase()] ?? label;
          (bagian === "views_per_jenis" ? tipeV : tipeI).push({ label: lb, v, persen });
        } else if (bagian === "gender" || bagian === "umur" || bagian === "negara" || bagian === "kota" || bagian === "sumber_trafik" || bagian === "kueri") {
          const key = ({ gender: "gender", umur: "age", negara: "countries", kota: "cities", sumber_trafik: "trafficSources", kueri: "searchQueries" } as const)[bagian];
          bagi[key].push({ label, v, persen });
        } else if (bagian === "jam_aktif") jam.push(v);
        else if (bagian === "postingan") {
          const kunci = `${kol(b, "judul")}|${kol(b, "tanggal")}`;
          const p = posts.get(kunci) ?? { caption: kol(b, "judul") || null, postedDate: kol(b, "tanggal") || null };
          p[label.toLowerCase()] = v;
          posts.set(kunci, p);
        } else if (bagian === "video") {
          video[label] = v;
          video.caption ??= kol(b, "judul") || null;
          video.postedDate ??= kol(b, "tanggal") || null;
        }
      }

      // persen dari layar Instagram diubah ke angka memakai total yang ada di screenshot yang sama
      const views = akun.views;
      for (const k of ["followerViews", "nonFollowerViews"] as const) if (persenAkun[k] !== undefined && views) akun[k] = Math.round((persenAkun[k] / 100) * views);
      const keAngka = (l: typeof tipeV, total?: number) => l.flatMap((x) => (!x.persen ? [{ label: x.label, value: x.v }] : total ? [{ label: x.label, value: Math.round((x.v / 100) * total) }] : []));
      // pembagian audiens: kalau AI memberi jumlah orang, jadikan persen
      const kePersen = (l: { label: string; v: number; persen: boolean }[]) => {
        if (!l.length) return [];
        if (l.every((x) => x.persen) || l.reduce((a, x) => a + x.v, 0) <= 100.5) return l.map((x) => ({ label: x.label, pct: x.v }));
        const tot = l.reduce((a, x) => a + x.v, 0) || 1;
        return l.map((x) => ({ label: x.label, pct: Math.round((x.v / tot) * 1000) / 10 }));
      };
      const maxJam = Math.max(0, ...jam);
      const tz = info.zona_waktu?.match(/([+-]\s*\d+(?:[.,]\d+)?)/)?.[1];

      // TikTok: AI kadang menulis "pengikut" untuk screenshot tab Penonton. Judul bagian di layar yang khas Penonton menang.
      const teks = (info.teks_layar ?? "").toLowerCase();
      const khasPenonton = /wawasan penonton|penonton baru|total penonton|penonton (yang )?kembali|viewer insights|new viewers|returning viewers|total viewers/.test(teks);
      const khasPengikut = /wawasan pengikut|total pengikut|aktivitas pengikut|pertumbuhan pengikut|pengikut bersih|follower insights|total followers|follower activity|net followers/.test(teks);
      const kind0 = HALAMAN[halaman] ?? (Object.keys(akun).length ? "account" : "other");
      const kind = platform === "tiktok" && kind0 === "followers" && khasPenonton && !khasPengikut ? "viewers" : kind0;

      return rapikan({
        n,
        kind,
        platform: platform === "ig" ? "instagram" : platform,
        uiTexts: pisahTeks(info.teks_layar),
        dateTexts: pisahTeks(info.teks_tanggal),
        period: { days: angka(info.periode_hari), start: info.mulai || null, end: info.selesai || null },
        video,
        posts: [...posts.values()],
        account: {
          ...akun,
          rounded,
          viewsByType: keAngka(tipeV, views),
          interactionsByType: keAngka(tipeI, akun.interactions),
          trafficSources: kePersen(bagi.trafficSources),
          searchQueries: kePersen(bagi.searchQueries),
        },
        audience: {
          gender: kePersen(bagi.gender),
          age: kePersen(bagi.age),
          countries: kePersen(bagi.countries),
          cities: kePersen(bagi.cities),
          citiesOf: info.kota_dari || null,
          newViewersPct,
          activeHours: maxJam > 1 ? jam.map((x) => x / maxJam) : jam,
          activeDay: HARI[(info.hari_aktif ?? "").toLowerCase()] ?? null,
          utcOffset: tz ? angka(tz.replace(/\s/g, "")) : null,
        },
        reason: HALAMAN[halaman] ? "" : "Halaman tidak dikenali",
      });
    });
}
