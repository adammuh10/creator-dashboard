# Menyalakan "Hubungkan akun" (TikTok dan Instagram)

Kodenya sudah ada di website. Tombolnya tampil "Segera hadir" sampai kunci aplikasi diisi di Vercel. Langkah di bawah dikerjakan pemilik website (butuh login dan verifikasi atas nama sendiri). Nama menu di situs developer kadang berubah sedikit.

Alamat website: `https://creator-dashboard-web.vercel.app` (ganti kalau pakai domain sendiri, dan samakan dengan `NEXT_PUBLIC_SITE_URL`).

## 1. TikTok

1. Buka developers.tiktok.com, masuk, lalu **Manage apps → Connect an app**. Pilih tipe **Web**.
2. Isi profil aplikasi: nama (Creator Dashboard), ikon, kategori, deskripsi singkat, dan URL:
   - Terms of Service: `https://creator-dashboard-web.vercel.app/syarat`
   - Privacy Policy: `https://creator-dashboard-web.vercel.app/privasi`
3. **Add products → Login Kit**. Di pengaturan Login Kit, tambahkan Redirect URI:
   `https://creator-dashboard-web.vercel.app/api/connect/tiktok/callback`
4. **Add products → Display API**.
5. Scopes yang dipakai: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`.
6. Ambil **Client key** dan **Client secret** dari halaman aplikasi.
7. **Sebelum review:** aktifkan **Sandbox**, lalu tambahkan akun TikTok kamu dan Feby sebagai **Target users / test users**. Akun-akun ini sudah bisa langsung menghubungkan.
8. **Untuk publik:** klik **Submit for review**. TikTok biasanya minta video demo alur login (rekam layar: Impor data → Hubungkan TikTok → izinkan → data muncul).

## 2. Instagram (Meta)

Syarat: akun Instagram harus **Kreator** atau **Bisnis** (Pengaturan Instagram → Jenis akun dan alat).

1. Buka developers.facebook.com → **My Apps → Create app**. Pilih use case Instagram (**Manage messaging & content on Instagram** atau yang sejenis), tipe **Business**.
2. Di menu **Instagram → API setup with Instagram login**:
   - catat **Instagram app ID** dan **Instagram app secret** (bukan Facebook App ID);
   - di **Set up Instagram business login → Business login settings**, isi OAuth redirect URI:
     `https://creator-dashboard-web.vercel.app/api/connect/instagram/callback`
3. Permission yang dipakai: `instagram_business_basic` dan `instagram_business_manage_insights`.
4. **App settings → Basic:** isi Privacy Policy URL (`/privasi`), Terms URL (`/syarat`), User data deletion URL (`https://creator-dashboard-web.vercel.app/hapus-akun`), ikon, kategori.
5. **Sebelum review:** di **App roles → Roles**, tambahkan akun Instagram kamu dan Feby sebagai **Instagram Tester**, lalu terima undangannya di Instagram (Pengaturan → Situs web dan aplikasi → Undangan tester). Akun tester sudah bisa menghubungkan selama aplikasi masih mode Development.
6. **Untuk publik:** **App Review → Permissions and features**, minta **Advanced Access** untuk dua permission di atas (perlu video demo dan penjelasan pemakaian), selesaikan **Business Verification**, lalu ubah aplikasi ke mode **Live**.

## 3. Isi kunci di Vercel

Vercel → project creator-dashboard-web → **Settings → Environment Variables**, isi untuk Production (dan Preview kalau perlu):

| Nama | Isi |
|---|---|
| `TIKTOK_CLIENT_KEY` | Client key TikTok |
| `TIKTOK_CLIENT_SECRET` | Client secret TikTok |
| `INSTAGRAM_APP_ID` | Instagram app ID |
| `INSTAGRAM_APP_SECRET` | Instagram app secret |

`CONNECT_SECRET` (kunci enkripsi token) sudah diisi. Jangan diganti: kalau diganti, semua akun harus menghubungkan ulang.

Setelah disimpan, klik **Redeploy** pada deployment terakhir. Tombol di halaman Impor data berubah dari "Segera hadir" menjadi "Hubungkan TikTok" / "Hubungkan Instagram".

## Cara kerjanya

- Pengguna klik Hubungkan → halaman izin TikTok/Instagram → kembali ke Impor data, data langsung ditarik.
- Token disimpan terenkripsi (AES-256-GCM) di tabel `user_state` milik pengguna itu sendiri (kunci `conn:tiktok` / `conn:instagram`). Tidak perlu tabel baru.
- Setiap dashboard dibuka, data disinkronkan otomatis kalau sinkron terakhir lebih dari 6 jam. Ada juga tombol Sinkronkan.
- Token TikTok (24 jam) diperbarui otomatis dengan refresh token (berlaku 1 tahun). Token Instagram (60 hari) diperpanjang otomatis saat sisa kurang dari 20 hari.
- TikTok tidak memberi riwayat followers harian. Dashboard mencatat total followers setiap kali sinkron, jadi grafik followers terbentuk seiring waktu. Riwayat lama bisa diisi dari file FollowerHistory.

## Batas data per platform

- **TikTok (Display API):** followers, total likes, dan per video: views, suka, komentar, bagikan, durasi, tanggal. Tidak ada demografi, jam aktif, simpan, atau durasi tonton (pakai file ekspor untuk itu).
- **Instagram:** per postingan: views, jangkauan, suka, komentar, bagikan, simpan, kunjungan profil, follow, rata-rata tonton Reels. Akun: jangkauan dan followers baru per hari (30 hari), demografi followers (butuh minimal 100 followers), jam online followers.

## Baca screenshot (opsional)

Untuk data yang tidak ikut lewat koneksi (simpan, jangkauan, durasi tonton, demografi, jam aktif), pengguna bisa upload screenshot TikTok Studio dari HP. Gambar dibaca AI, angkanya disimpan, gambarnya tidak.

1. Buat API key di console.anthropic.com → API Keys.
2. Vercel → Settings → Environment Variables → `ANTHROPIC_API_KEY` (Production, Sensitive), lalu redeploy.
3. Tanpa kunci ini, opsi screenshot tersembunyi dan aplikasi tetap jalan dengan file ekspor.

Batas: 40 screenshot per pengguna per hari. Biaya kira-kira $0,02 per screenshot.
