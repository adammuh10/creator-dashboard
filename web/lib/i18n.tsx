"use client";
// Bahasa tampilan: Indonesia (asli), English, Bahasa Melayu.
// Kamus memakai kalimat Indonesia sebagai kunci, jadi teks yang belum diterjemahkan tetap tampil dalam Bahasa Indonesia.
// Parameter ditulis {nama} dan diganti saat dipanggil: t("{n} hari", { n: 7 }).
import { Fragment, createContext, useCallback, useContext, useEffect, useLayoutEffect, type ReactNode } from "react";
import { useAuth } from "./auth";
import { aturLokal } from "./lokal";
import { useLocal } from "./store";
import { buatPenerjemah, pasangPenerjemah } from "./terjemah-dom";

export type Bahasa = "id" | "en" | "ms";
export const BAHASA: { v: Bahasa; label: string; ket: string }[] = [
  { v: "id", label: "Bahasa Indonesia", ket: "Bahasa asli aplikasi" },
  { v: "en", label: "English", ket: "The whole dashboard" },
  { v: "ms", label: "Bahasa Melayu", ket: "Menu, tajuk halaman dan Ringkasan" },
];

type Isi = { en: string; ms: string };
const K: Record<string, Isi> = {
  // menu
  Analitik: { en: "Analytics", ms: "Analitik" },
  Kerja: { en: "Work", ms: "Kerja" },
  Lainnya: { en: "More", ms: "Lain-lain" },
  Ringkasan: { en: "Overview", ms: "Ringkasan" },
  "Saran AI": { en: "AI tips", ms: "Cadangan AI" },
  Saran: { en: "Tips", ms: "Cadangan" },
  Postingan: { en: "Posts", ms: "Hantaran" },
  Audiens: { en: "Audience", ms: "Audiens" },
  "To-do list": { en: "To-do list", ms: "Senarai tugasan" },
  "Ide & Tren": { en: "Ideas & trends", ms: "Idea & trend" },
  Endorsement: { en: "Endorsements", ms: "Endorsement" },
  Laporan: { en: "Reports", ms: "Laporan" },
  "Impor data": { en: "Import data", ms: "Import data" },
  Pengaturan: { en: "Settings", ms: "Tetapan" },
  Akun: { en: "Account", ms: "Akaun" },
  "Apa yang baru": { en: "What's new", ms: "Apa yang baharu" },
  Menu: { en: "Menu", ms: "Menu" },
  Tampilan: { en: "Appearance", ms: "Paparan" },
  Keluar: { en: "Sign out", ms: "Log keluar" },
  segera: { en: "soon", ms: "akan datang" },
  baru: { en: "new", ms: "baharu" },
  Tutup: { en: "Close", ms: "Tutup" },
  "Akun demo": { en: "Demo account", ms: "Akaun demo" },
  "Menu utama": { en: "Main menu", ms: "Menu utama" },
  "Buka menu": { en: "Open menu", ms: "Buka menu" },
  "Tutup menu": { en: "Close menu", ms: "Tutup menu" },
  "Ada yang baru": { en: "Something new", ms: "Ada yang baharu" },
  // judul halaman
  "Taruh file ekspor atau screenshot insight di satu tempat. Jenisnya dikenali sendiri, dan screenshot dicek dulu sebelum disimpan.": {
    en: "Drop export files or insight screenshots in one place. The type is detected automatically, and screenshots are checked before saving.",
    ms: "Letakkan fail eksport atau tangkapan skrin insight di satu tempat. Jenisnya dikenal pasti sendiri, dan tangkapan skrin disemak dahulu sebelum disimpan.",
  },
  "Tren yang sedang dicari orang Indonesia, kata kunci yang diketik di Google dan YouTube, momen yang akan datang, dan bank ide kontenmu.": {
    en: "What people are searching for, keywords typed on Google and YouTube, upcoming moments, and your content idea bank.",
    ms: "Apa yang sedang dicari orang, kata kunci di Google dan YouTube, momen akan datang, dan bank idea kandunganmu.",
  },
  "Siapa yang menonton: umur, gender, lokasi, jam aktif, dan pertumbuhan followers.": {
    en: "Who is watching: age, gender, location, active hours, and follower growth.",
    ms: "Siapa yang menonton: umur, jantina, lokasi, waktu aktif, dan pertumbuhan pengikut.",
  },
  "Profil, privasi, dan pengingat.": { en: "Profile, privacy, and reminders.", ms: "Profil, privasi, dan peringatan." },
  "Riwayat perubahan Kreatorku, versi terbaru paling atas.": { en: "Kreatorku change history, newest first.", ms: "Sejarah perubahan Kreatorku, versi terbaharu di atas." },
  "Kerja sama yang sudah deal, invoice dengan pajak dan tanda tangan, dan rate card. Khusus untuk kreator.": {
    en: "Closed brand deals, invoices with tax and signature, and rate cards. Made for creators.",
    ms: "Kerjasama yang sudah dipersetujui, invois dengan cukai dan tandatangan, dan kad kadar. Khas untuk kreator.",
  },
  "Saran dihitung dari data impormu.": { en: "Tips are calculated from your imported data.", ms: "Cadangan dikira daripada data importmu." },
  "Rapor performa, media kit, dan laporan kampanye dari data impormu.": { en: "Performance reports, media kit, and campaign reports from your data.", ms: "Laporan prestasi, media kit, dan laporan kempen daripada datamu." },
  "Rapor untuk dirimu sendiri, media kit untuk calon brand, dan laporan hasil untuk brand yang sudah bayar.": {
    en: "A report card for yourself, a media kit for prospective brands, and results reports for brands that paid.",
    ms: "Laporan untuk dirimu sendiri, media kit untuk bakal jenama, dan laporan hasil untuk jenama yang sudah membayar.",
  },
  "Semua metrik insight per postingan dari data impormu.": { en: "Every insight metric per post from your data.", ms: "Semua metrik insight bagi setiap hantaran." },
  "Semua postinganmu dengan sampul, kalender, dan tabel. Ketuk satu postingan untuk melihat detailnya.": {
    en: "All your posts as covers, calendar, and table. Tap a post to see its details.",
    ms: "Semua hantaranmu dengan sampul, kalendar, dan jadual. Ketik satu hantaran untuk melihat butirannya.",
  },
  "Dashboard-mu masih kosong. Mulai dengan impor data.": { en: "Your dashboard is still empty. Start by importing data.", ms: "Papan pemukamu masih kosong. Mulakan dengan import data." },
  "Apa yang dikerjakan hari ini, besok, dan siapa brand yang perlu di-follow up. Konten endorse mengikuti alur dari rate card sampai insight.": {
    en: "What to do today and tomorrow, and which brands need a follow-up. Sponsored content follows the flow from rate card to insight.",
    ms: "Apa yang perlu dibuat hari ini dan esok, dan jenama mana yang perlu disusuli. Kandungan tajaan mengikut aliran dari kad kadar hingga insight.",
  },
  "Bahasa, tampilan, akun, dan catatan rilis.": { en: "Language, appearance, account, and release notes.", ms: "Bahasa, paparan, akaun, dan nota keluaran." },
  // Pengaturan
  Bahasa: { en: "Language", ms: "Bahasa" },
  "Profil, keamanan, privasi, unduh atau hapus data": { en: "Profile, security, privacy, download or delete data", ms: "Profil, keselamatan, privasi, muat turun atau padam data" },
  "Riwayat perubahan aplikasi": { en: "App change history", ms: "Sejarah perubahan aplikasi" },
  "Tema warna": { en: "Colour theme", ms: "Tema warna" },
  "Tur fitur": { en: "Feature tour", ms: "Lawatan ciri" },
  "Lihat lagi pengenalan semua fitur": { en: "Replay the introduction to every feature", ms: "Lihat semula pengenalan semua ciri" },
  "Mulai tur": { en: "Start tour", ms: "Mula lawatan" },
  "Menu, judul halaman, dan Ringkasan sudah diterjemahkan. Penjelasan di halaman lain masih dalam Bahasa Indonesia dan diterjemahkan bertahap.": {
    en: "Menus, page titles, and the Overview are translated. Explanations on other pages are still in Indonesian and are being translated step by step.",
    ms: "Menu, tajuk halaman, dan Ringkasan sudah diterjemahkan. Penerangan di halaman lain masih dalam Bahasa Indonesia dan diterjemahkan secara berperingkat.",
  },
  "← Pengaturan": { en: "← Settings", ms: "← Tetapan" },
  // Ringkasan
  "Halo, {nama}": { en: "Hi, {nama}", ms: "Hai, {nama}" },
  "Semua angka di halaman ini untuk {p}, {h} terakhir. Ganti periode di bawah, semua bagian ikut berubah.": {
    en: "Every number on this page is for {p}, the last {h}. Change the period below and every section follows.",
    ms: "Semua nombor di halaman ini untuk {p}, {h} terakhir. Tukar tempoh di bawah, semua bahagian ikut berubah.",
  },
  "{h} terakhir": { en: "last {h}", ms: "{h} terakhir" },
  "{v} views dalam {h} terakhir": { en: "{v} views in the last {h}", ms: "{v} tontonan dalam {h} terakhir" },
  "Views {h} terakhir belum ada": { en: "No views for the last {h} yet", ms: "Tiada tontonan untuk {h} terakhir lagi" },
  Views: { en: "Views", ms: "Tontonan" },
  "Followers baru": { en: "New followers", ms: "Pengikut baharu" },
  Engagement: { en: "Engagement", ms: "Penglibatan" },
  "Kunjungan profil": { en: "Profile visits", ms: "Lawatan profil" },
  "Postingan baru": { en: "New posts", ms: "Hantaran baharu" },
  "+ Isi angka": { en: "+ Add number", ms: "+ Isi nombor" },
  Ubah: { en: "Edit", ms: "Ubah" },
  Simpan: { en: "Save", ms: "Simpan" },
  Batal: { en: "Cancel", ms: "Batal" },
  "Saran utama untukmu": { en: "Your top tip", ms: "Cadangan utama untukmu" },
  "Lihat dan ubah semua angka per periode →": { en: "See and edit all numbers by period →", ms: "Lihat dan ubah semua nombor mengikut tempoh →" },
  "Target {h}": { en: "Target for {h}", ms: "Sasaran {h}" },
  "Views per hari": { en: "Views per day", ms: "Tontonan sehari" },
  "Interaksi per hari": { en: "Interactions per day", ms: "Interaksi sehari" },
  "Dari penonton jadi followers": { en: "From viewers to followers", ms: "Daripada penonton menjadi pengikut" },
  "Dari mana views-mu": { en: "Where your views come from", ms: "Dari mana tontonanmu" },
  "Platform mana yang menghasilkan?": { en: "Which platform performs?", ms: "Platform mana yang menghasilkan?" },
  "Jam unggah terbaik": { en: "Best time to post", ms: "Waktu muat naik terbaik" },
  "Postingan teratas": { en: "Top posts", ms: "Hantaran teratas" },
  "Kalender posting": { en: "Posting calendar", ms: "Kalendar hantaran" },
  Gabungan: { en: "Combined", ms: "Gabungan" },
  Semua: { en: "All", ms: "Semua" },
  Platform: { en: "Platform", ms: "Platform" },
  Periode: { en: "Period", ms: "Tempoh" },
  // tur fitur
  "Lewati tur": { en: "Skip tour", ms: "Langkau lawatan" },
  Kembali: { en: "Back", ms: "Kembali" },
  Lanjut: { en: "Next", ms: "Seterusnya" },
  Selesai: { en: "Done", ms: "Selesai" },
  "Mulai impor data": { en: "Start importing data", ms: "Mula import data" },
  "Selamat datang di Kreatorku!": { en: "Welcome to Kreatorku!", ms: "Selamat datang ke Kreatorku!" },
  "Tur singkat ini menunjukkan isi setiap menu, kurang dari 1 menit. Kamu bisa melewatinya kapan saja dan memutarnya lagi dari Pengaturan.": { en: "This short tour shows what each menu does, in under a minute. You can skip it any time and replay it from Settings.", ms: "Lawatan ringkas ini menunjukkan isi setiap menu, kurang daripada 1 minit. Anda boleh melangkaunya bila-bila masa dan memainkannya semula dari Tetapan." },
  "Mulai dari sini. Unggah file ekspor TikTok atau Instagram, atau screenshot Insight. Angka yang belum ada bisa kamu isi sendiri di tabel Data per periode.": { en: "Start here. Upload your TikTok or Instagram export file, or Insights screenshots. Missing numbers can be filled in yourself in the Data per period table.", ms: "Mula di sini. Muat naik fail eksport TikTok atau Instagram, atau tangkapan skrin Insight. Angka yang belum ada boleh diisi sendiri dalam jadual Data per tempoh." },
  "Angka utama akunmu untuk 7 hari sampai 1 tahun: views, followers baru, engagement, kunjungan profil, target, dan temuan dalam bahasa sederhana.": { en: "Your key account numbers from 7 days to 1 year: views, new followers, engagement, profile visits, targets, and findings in plain language.", ms: "Angka utama akaun anda dari 7 hari hingga 1 tahun: tontonan, pengikut baharu, engagement, lawatan profil, sasaran dan dapatan dalam bahasa mudah." },
  "Rencana konten dan jam unggah terbaik dari pola datamu sendiri. Kirim rencananya ke To-do list sekali tekan.": { en: "Content plans and the best posting times from your own data. Send a plan to your To-do list in one tap.", ms: "Rancangan kandungan dan waktu muat naik terbaik daripada corak data anda sendiri. Hantar rancangan ke Senarai tugasan dengan satu ketikan." },
  "Semua kontenmu dalam kartu, kalender, atau tabel, lengkap dengan views dan engagement tiap postingan.": { en: "All your content as cards, a calendar or a table, with views and engagement for every post.", ms: "Semua kandungan anda dalam kad, kalendar atau jadual, lengkap dengan tontonan dan engagement setiap hantaran." },
  "Siapa penontonmu: umur, gender, kota dan negara, serta kapan mereka paling aktif.": { en: "Who watches you: age, gender, cities and countries, and when they are most active.", ms: "Siapa penonton anda: umur, jantina, bandar dan negara, serta bila mereka paling aktif." },
  "Kerjakan konten harian dan endorse dari rate card sampai insight. Ada tampilan Papan, Tabel, dan Kalender. Buka kartu untuk brief, storyline AI, Google Docs, dan checklist.": { en: "Work through daily and sponsored content from rate card to insights. Board, Table and Calendar views. Open a card for the brief, AI storyline, Google Docs and checklist.", ms: "Uruskan kandungan harian dan endorse dari kad kadar hingga insight. Paparan Papan, Jadual dan Kalendar. Buka kad untuk taklimat, jalan cerita AI, Google Docs dan senarai semak." },
  "Pastikan niche-mu, lalu lihat tren dan berita yang masuk niche, kata kunci yang dicari orang, dan inspo langsung di TikTok dan Instagram.": { en: "Confirm your niche, then see trends and news in that niche, what people search for, and inspiration straight from TikTok and Instagram.", ms: "Sahkan niche anda, kemudian lihat trend dan berita dalam niche itu, kata kunci yang dicari orang, dan inspirasi terus di TikTok dan Instagram." },
  "Catat kerja sama brand, buat invoice dan kwitansi PDF, susun rate card, dan pantau mana yang sudah dibayar.": { en: "Log brand deals, create PDF invoices and receipts, build a rate card, and track what has been paid.", ms: "Catat kerjasama jenama, buat invois dan resit PDF, susun kad kadar, dan pantau yang sudah dibayar." },
  "Laporan bulanan, media kit, dan laporan kampanye untuk brand, siap diunduh PDF.": { en: "Monthly reports, media kit and campaign reports for brands, ready to download as PDF.", ms: "Laporan bulanan, kit media dan laporan kempen untuk jenama, sedia dimuat turun sebagai PDF." },
  "Akun, bahasa, tema warna, dan Apa yang baru. Tur ini bisa diputar lagi dari sini.": { en: "Account, language, colour theme and What's new. You can replay this tour from here.", ms: "Akaun, bahasa, tema warna dan Apa yang baharu. Lawatan ini boleh dimainkan semula dari sini." },
};

const Ctx = createContext<{ bahasa: Bahasa; setBahasa: (b: Bahasa) => void }>({ bahasa: "id", setBahasa: () => {} });

/** Kamus English lengkap (dimuat hanya kalau English dipilih) dijadikan satu fungsi penerjemah. */
let penerjemah: Promise<(s: string) => string> | null = null;
const muatPenerjemah = () =>
  (penerjemah ??= import("./kamus-en.json").then((m) => {
    const kamus: Record<string, string> = { ...(m.default as Record<string, string>) };
    for (const [k, v] of Object.entries(K)) if (!/\{[a-z]/i.test(k)) kamus[k] ??= v.en;
    return buatPenerjemah(kamus);
  }).catch((e) => {
    penerjemah = null;
    throw e;
  }));

/** Baca pilihan bahasa langsung dari penyimpanan lokal supaya tampilan pertama sudah benar (tanpa kedip). */
function bahasaTersimpan(uid: string | null): Bahasa {
  try {
    const v = JSON.parse(localStorage.getItem(uid ? `cd-u-${uid}-bahasa` : "cd-bahasa") ?? "null");
    return v === "en" || v === "ms" ? v : "id";
  } catch {
    return "id";
  }
}

export function BahasaProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const uid = session?.user.id ?? null;
  const [bahasa, setBahasa] = useLocal<Bahasa>("bahasa", typeof window === "undefined" ? "id" : bahasaTersimpan(uid));
  aturLokal(bahasa); // angka & tanggal di fungsi lib mengikuti bahasa sebelum anak dirender
  useEffect(() => {
    document.documentElement.lang = bahasa;
  }, [bahasa]);
  // English: pasang penerjemah sebelum layar dilukis; isi disembunyikan sebentar selagi kamus dimuat
  useLayoutEffect(() => {
    if (bahasa !== "en") return;
    let lepas: (() => void) | undefined;
    let batal = false;
    const html = document.documentElement;
    html.classList.add("muat-bahasa");
    const darurat = setTimeout(() => html.classList.remove("muat-bahasa"), 2500);
    muatPenerjemah()
      .then((tr) => {
        if (!batal) lepas = pasangPenerjemah(tr);
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(darurat);
        html.classList.remove("muat-bahasa");
      });
    return () => {
      batal = true;
      clearTimeout(darurat);
      html.classList.remove("muat-bahasa");
      lepas?.();
    };
  }, [bahasa]);
  // ganti bahasa = susun ulang halaman, supaya angka dan tanggal ikut berganti format
  return (
    <Ctx.Provider value={{ bahasa, setBahasa }}>
      <Fragment key={bahasa}>{children}</Fragment>
    </Ctx.Provider>
  );
}

export const useBahasa = () => useContext(Ctx);

export const terjemah = (bahasa: Bahasa, s: string, p?: Record<string, string | number>) => {
  let out = bahasa === "id" ? s : K[s]?.[bahasa] ?? s;
  if (p) for (const [k, v] of Object.entries(p)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
};

/** t("Ringkasan") → "Overview" saat bahasa Inggris. Teks tanpa terjemahan tampil apa adanya. */
export function useT() {
  const { bahasa } = useContext(Ctx);
  return useCallback((s: string, p?: Record<string, string | number>) => terjemah(bahasa, s, p), [bahasa]);
}

/** "7 hari" / "7 days" / "1 tahun" / "1 year" */
export const hariDalam = (bahasa: Bahasa, n: number) => (bahasa === "en" ? (n === 365 ? "1 year" : n === 730 ? "2 years" : `${n} days`) : n === 365 ? "1 tahun" : n === 730 ? "2 tahun" : `${n} hari`);
