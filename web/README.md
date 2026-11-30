# Creator Dashboard (web)

Next.js 16 (App Router, Turbopack) + Tailwind CSS 4 + Motion.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Isi

- **Ringkasan, Saran AI, Postingan, Audiens:** analitik lengkap dengan grafik
  bergerak (diputar saat bagiannya muncul di layar).
- **Tugas:** hari ini, papan per tahap, kalender; konten baru dengan tugas
  mundur dari tanggal terbit.
- **Ide & Tren:** bank ide (jadwalkan ke Tugas), hashtag dari postingan sendiri,
  saran topik, tautan tren.
- **Cuan:** kerja sama, invoice (pajak, gross-up, rinci/ringkas, terbilang,
  tanda tangan, kwitansi, arsip), rate card manual/otomatis + paket, data penagih.
- **Laporan:** mingguan/bulanan, siap unduh PDF.
- **Impor:** CSV dari TikTok Studio, Meta Business Suite, YouTube Studio dengan
  pengenalan kolom otomatis.
- **Akun:** profil, langganan, privasi (unduh data, hapus akun), notifikasi.
- **Warna:** hanya #0549AC, #FAF6ED, #212121, #FFFFFF. Tema Krem, Putih, Biru, Hitam.

Pratinjau satu file: `npm run preview:build` → `preview/dist/index.html`.

## Catatan

- Data masih **data contoh** (`lib/demo.ts`), dibuat deterministik. Tahap
  berikutnya: login + database (Supabase) dan impor file ekspor.
- Warna data per platform tetap (TikTok biru, Instagram oranye, YouTube
  hijau toska) karena sudah divalidasi untuk buta warna; tema hanya mengubah
  warna antarmuka dan grafik satu warna.
- Semua animasi mati otomatis kalau pengguna memilih "kurangi gerakan" di
  perangkatnya.
