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

Aplikasi Meta yang dibuat sejak akhir Oktober 2026 tidak lagi punya "API setup with Instagram login". Yang tersedia **API setup with Unified login** (login Terpadu, lewat Facebook Login for Business + konfigurasi). Website mendukung keduanya: kalau `INSTAGRAM_CONFIG_ID` diisi, website memakai login Terpadu.

1. developers.facebook.com → **Create app** → use case **Manage messaging & content on Instagram**.
2. **Use cases → Customize → API setup with Unified login → Buat konfigurasi**:
   - variasi login Umum, aset **Akun Instagram**;
   - izin: `instagram_basic` dan `instagram_manage_insights` (yang lain tidak perlu);
   - catat **Configuration ID**.
3. **Facebook Login for Business → Settings → Valid OAuth Redirect URIs**:
   `https://creator-dashboard-web.vercel.app/api/connect/instagram/callback`
4. **App settings → Basic**: catat **App ID** dan **App Secret** (aplikasi Meta/Facebook).
5. Selama mode Development, akun Facebook yang login harus punya peran di aplikasi (**App roles → Roles**).
6. Saat menghubungkan, pengguna masuk dengan Facebook, lalu memilih akun Instagram-nya di jendela izin Meta.

## 3. Isi kunci di Vercel

Vercel → project creator-dashboard-web → **Settings → Environment Variables**, isi untuk Production (dan Preview kalau perlu):

| Nama | Isi |
|---|---|
| `TIKTOK_CLIENT_KEY` | Client key TikTok |
| `TIKTOK_CLIENT_SECRET` | Client secret TikTok |
| `INSTAGRAM_APP_ID` | App ID (login Terpadu) atau Instagram app ID (aplikasi lama) |
| `INSTAGRAM_APP_SECRET` | App Secret (login Terpadu) atau Instagram app secret (aplikasi lama) |
| `INSTAGRAM_CONFIG_ID` | Configuration ID login Terpadu (kosongkan untuk aplikasi lama) |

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
