# Review aplikasi Meta / Instagram (Kreatorku)

Tujuan: aplikasi Meta kita bisa **Live**, supaya semua kreator bisa klik "Hubungkan Instagram", bukan hanya akun yang punya peran di aplikasi.

Semua dikerjakan di **developers.facebook.com → My Apps → aplikasi Kreatorku**. Teks bahasa Inggris di bawah tinggal disalin ke form, karena reviewer Meta membaca bahasa Inggris.

---

## Bagian 0. Pindahkan alamat ke kreatorku.my.id (wajib sebelum review)

1. **App settings → Basic**:
   - **App domains**: `kreatorku.my.id`
   - **Privacy Policy URL**: `https://kreatorku.my.id/privacy` (versi Inggris dari /privasi)
   - **Terms of Service URL**: `https://kreatorku.my.id/terms` (versi Inggris dari /syarat)
   - **User data deletion**: pilih *Data deletion instructions URL*, isi `https://kreatorku.my.id/delete-account` (versi Inggris dari /hapus-akun)
   - **App icon**: `docs/aset/kreatorku-ikon-1024.png`
   - **Category**: Business and pages (atau yang paling dekat)
   - **Website** (Add platform → Website, kalau belum ada): `https://kreatorku.my.id`
   - Klik **Save changes**.
2. **Redirect URI**. Tambahkan `https://kreatorku.my.id/api/connect/instagram/callback`. Alamat `vercel.app` boleh dihapus. Tempatnya tergantung jenis login:
   - Login Terpadu: **Facebook Login for Business → Settings → Valid OAuth Redirect URIs**
   - Login Instagram: **Instagram → API setup with Instagram login → Business login settings → OAuth redirect URIs**
3. Tes: buka kreatorku.my.id → Impor data → Putuskan Instagram → Hubungkan Instagram lagi. Harus bisa kembali ke dashboard tanpa error "URL blocked".

## Bagian 1. Verifikasi bisnis

Izin insight Instagram butuh **Advanced Access**, dan Meta biasanya mensyaratkan **Business Verification**.

- **App settings → Basic → Verification**, atau business.facebook.com → **Security center → Start verification**.
- Siapkan nama usaha (gamagerplis), alamat, nomor telepon, dan dokumen: NIB dari OSS, atau surat keterangan usaha. Website kreatorku.my.id dan email `halo@kreatorku.my.id` bisa dipakai sebagai bukti domain.
- Proses biasanya beberapa hari kerja.

## Bagian 2. Izin yang diminta

Hanya minta izin yang benar-benar dipakai. Izin lain bikin review ditolak.

| Login Terpadu | Login Instagram | Dipakai untuk |
|---|---|---|
| `instagram_basic` | `instagram_business_basic` | Username, foto profil, followers, daftar postingan |
| `instagram_manage_insights` | `instagram_business_manage_insights` | Views, jangkauan, interaksi per postingan dan akun, demografi followers |

Yang **diajukan**: cuma `instagram_basic` dan `instagram_manage_insights` (keduanya sudah ribuan panggilan API, syarat Meta terpenuhi).

Yang **tidak** diajukan:
- `pages_show_list`, `business_management`: tidak perlu. Kreatorku menemukan akun IG lewat `me/assigned_instagram_accounts` (akun yang dicentang di jendela izin), bukan lewat Page.
- `instagram_business_basic`, `instagram_business_manage_insights`: untuk jalur Login Instagram, tidak dipakai selama Login Terpadu aktif. Biarkan di akses standar.
- `instagram_manage_messages`: tidak dipakai. Hapus dari kasus penggunaan.

### Penjelasan per izin (kolom "How will your app use this permission?")

**instagram_basic / instagram_business_basic**
> Kreatorku is an analytics dashboard for content creators. We use this permission to read the connected Instagram professional account's username, profile picture, follower count, media count and the list of the creator's own posts (caption, media type, permalink, timestamp, like and comment counts). This data is shown only to the creator who connected the account: on the "Connect account" card in Import data, the Overview page (followers and best posts) and the Posts page (all posts with their metrics). We never publish, edit or delete content.

**instagram_manage_insights / instagram_business_manage_insights**
> We use this permission to read insights for the creator's own professional account and posts: views, reach, saves, shares and total interactions per post, account-level views, reach, interactions and follows for the last 7, 14, 30, 60 and 90 days, and follower demographics (age, gender, city, country) plus online follower hours. These numbers power the Overview page (period totals and charts), the Audience page (demographics map and best posting hours) and the Reports page, where the creator downloads a monthly report / media kit to share with brands. Data is only visible to that creator and is never sold or shared with third parties. Disconnecting removes the access token immediately, and all data is deleted when the creator deletes their account.

## Bagian 3. Akun tes untuk reviewer

Reviewer Meta harus bisa masuk ke Kreatorku.

1. Buat akun Kreatorku khusus reviewer, misalnya `review@kreatorku.my.id`, lewat halaman daftar. Kata sandinya **jangan dikirim ke Claude**, langsung tulis di form Meta.
2. Masuk sekali pakai akun reviewer itu, lalu **Pengaturan → Bahasa → English**, supaya reviewer langsung melihat dashboard berbahasa Inggris. Keluar lagi.
3. Di form review bagian **App verification / Testing instructions**, tempel:

> 1. Open https://kreatorku.my.id/masuk and sign in with the test account below. The dashboard is already set to English.
> 2. In the left menu open "Import data". In the "Connect account" card, click "Connect Instagram".
> 3. In the Facebook Login for Business window, choose the Facebook profile that manages an Instagram professional (Business or Creator) account, select that Instagram account, click Continue, then Save. Kreatorku only asks for access to profile and posts (instagram_basic) and insights (instagram_manage_insights).
> 4. You return to Kreatorku and the sync starts automatically (about 20–40 seconds). Then open "Overview" and choose the "Instagram" tab for account totals per period, "Posts" for per-post insights, "Audience" for follower demographics, and "Reports" for the report card.
> 5. "Disconnect" on the Instagram card in "Import data" deletes the access token immediately.
> Privacy Policy: https://kreatorku.my.id/privacy. Data deletion: https://kreatorku.my.id/delete-account
>
> Test account: [email] / [password]

## Bagian 4. Video demo (screencast)

Meta meminta satu video per izin, tapi satu video yang menunjukkan semuanya boleh diunggah ke setiap izin.

Persiapan: rekam di laptop pakai QuickTime (File → New Screen Recording). Ganti bahasa dashboard ke **English** di Pengaturan. Putuskan Instagram dulu supaya alur login terekam dari awal. Gerakkan mouse pelan dan tahan 2–3 detik di tiap layar.

| # | Yang direkam | Izin yang ditunjukkan |
|---|---|---|
| 1 | Buka `kreatorku.my.id`, alamat terlihat, lalu masuk | — |
| 2 | Impor data → klik **Connect Instagram** | Titik masuk login |
| 3 | Jendela izin Meta/Instagram: tahan 3 detik supaya daftar izin terbaca, pilih akun Instagram, klik **Allow / Izinkan** | Semua izin |
| 4 | Kembali ke Kreatorku, tunggu sinkron selesai. Kartu Instagram menampilkan foto profil dan @username | basic |
| 5 | **Summary**: tunjuk followers, lalu ganti periode 7 → 30 → 90 hari dan tunjukkan angka views/reach berubah | basic + insights |
| 6 | **Posts**: buka satu postingan, tunjukkan views, reach, saves, shares | insights |
| 7 | **Audience**: peta kota/negara, umur, gender, jam online | insights |
| 8 | **Reports**: unduh laporan bulanan atau media kit | insights |
| 9 | Kembali ke Impor data → **Disconnect** Instagram | Pengguna bisa mencabut akses |
| 10 | Buka `kreatorku.my.id/privasi` dan `kreatorku.my.id/hapus-akun` | Kebijakan data |

Format MP4, usahakan di bawah 100 MB.

**Status: selesai (15 Des 2026).** Video final berdurasi 2:21 (21,5 MB) dengan teks penjelasan bahasa Inggris. Layar izin hanya menampilkan dua izin (profil & postingan, insight). File disimpan Adam dan Feby, tidak di repo.

## Bagian 5. Kirim (dashboard Meta model baru, dikerjakan 15 Des 2026)

1. **Kasus penggunaan → Kelola pesan & konten di Instagram → Sesuaikan**. Langkah 3 (webhook) dilewati, Kreatorku tidak memakainya. Langkah 4 → **Buka tinjauan aplikasi** → **Lanjutkan**.
2. Di jendela "Minta akses lanjutan", kosongkan semua yang direkomendasikan kecuali `instagram_manage_insights`. Di daftar pengajuan, hapus `instagram_manage_messages` (ikon tong sampah). Sisa: `instagram_basic`, `instagram_manage_insights`.
3. **Penggunaan diizinkan**: teks Bagian 2 + baris menit video, unggah video yang sama di kedua izin.
   - instagram_basic: 0:11 connect Instagram, 0:34 layar izin, 0:52 profil & postingan masuk, 1:14 Posts.
   - instagram_manage_insights: 0:34 layar izin, 0:56 Overview → Instagram, 1:27 detail postingan, 1:32 Audience, 1:48 Reports, 1:57 Disconnect.
4. **Penanganan data**:
   - Pengolah data: Adam Muhammad Irsyad Rifat (Kreatorku), Indonesia; Cloudflare, Inc., Indonesia/Singapura/AS; Supabase, Inc., Singapura/AS. Cadangan GitHub tidak dicantumkan karena terenkripsi dan GitHub tidak bisa membacanya.
   - Penanggung jawab: Adam Muhammad Irsyad Rifat, Indonesia.
   - Permintaan otoritas publik 12 bulan terakhir: Tidak.
   - Kebijakan: tinjauan legalitas, minimalisasi data, dokumentasi permintaan.
5. **Petunjuk peninjau**: perlu platform **Situs web** `https://kreatorku.my.id/` di Pengaturan aplikasi → Dasar. Instruksi = Bagian 3 dalam bahasa Inggris. Facebook Login terintegrasi: Ya. Akun tes ditaruh di kolom kode akses (Kreatorku berbayar); kata sandi diketik sendiri oleh Adam.
6. **Kirim untuk ditinjau**. Setelah terkirim pengajuan tidak bisa diedit. Biasanya selesai dalam 1–2 minggu, kabar masuk ke Kotak Masuk Pemberitahuan dan email.
7. Selama ditinjau: jangan ubah izin, URL kebijakan, atau kata sandi akun reviewer.
8. Setelah disetujui, buka **Terbitkan** dan terbitkan aplikasi (mode Live).
9. Kalau ditolak, salin alasan penolakannya ke Claude untuk diperbaiki.
