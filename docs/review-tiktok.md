# Review aplikasi TikTok (Kreatorku)

Tujuan: aplikasi TikTok kita disetujui jadi **Live**, supaya semua pengguna bisa klik "Hubungkan TikTok", bukan cuma akun test di Sandbox.

Semua dikerjakan di **developers.tiktok.com → Manage apps → aplikasi Kreatorku**. Teks berbahasa Inggris di bawah tinggal disalin ke form, karena reviewer TikTok membaca bahasa Inggris.

---

## Bagian 0. Pindahkan alamat ke kreatorku.my.id (wajib sebelum review)

Aplikasi TikTok masih terdaftar dengan alamat Vercel lama. Selama belum diganti, pengguna baru tidak bisa menghubungkan akun.

1. **App details → Website URL**: `https://kreatorku.my.id`
2. **Terms of Service URL**: `https://kreatorku.my.id/syarat`
3. **Privacy Policy URL**: `https://kreatorku.my.id/privasi`
4. **Login Kit → Redirect URI**: tambahkan `https://kreatorku.my.id/api/connect/tiktok/callback`. Alamat Vercel lama boleh dihapus.
5. **Verifikasi domain**: TikTok minta bukti bahwa domain ini milik kita.
   - Pilih verifikasi **URL prefix** `https://kreatorku.my.id/`.
   - TikTok memberi file `.txt` atau kode `tiktok-developers-site-verification=...`.
   - Kirim nama file atau kodenya ke Claude, lalu Claude yang memasangnya di website. Kode ini bukan rahasia.
6. **App icon**: logo Kreatorku (bingkai kamera), PNG 1024×1024. Minta ke Claude kalau belum ada filenya.

## Bagian 1. Isian form

**App name:** Kreatorku

**Category:** Business / Productivity (pilih yang paling dekat)

**Description** (maksimal 120 karakter):
> Analytics dashboard for content creators: track TikTok video performance, plan content, and manage brand deals.

**Products:** Login Kit

**Scopes:** `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`

### Penjelasan per scope

**user.info.basic**
> Used to identify the connected account. We show the creator's display name and avatar on the "Connected accounts" card in Import data, so the creator can confirm which TikTok account is linked.

**user.info.profile**
> Used to show the creator's @username and profile link on the connected account card and in the creator's media kit, which the creator shares with brands.

**user.info.stats**
> Used to show follower count, following count, total likes and video count on the Summary (Ringkasan) page. We record the follower count at each sync so the creator can see follower growth over time.

**video.list**
> Used to list the creator's own public videos with views, likes, comments, shares and publish date. These power the Posts page (cards, calendar, table), the top-performing content charts on the Summary page, and the monthly performance report. We only read data; we never post, edit or delete videos.

### Penjelasan alur aplikasi (kolom "How does your app use these products and scopes", maksimal 1000 karakter)
> Kreatorku is a web dashboard for content creators in Indonesia. A creator signs in to Kreatorku with email, opens "Import data" and clicks "Connect TikTok". They are sent to TikTok Login Kit, review the requested permissions and approve. TikTok redirects back to Kreatorku, where we exchange the code for a token on our server, store it encrypted (AES-256-GCM), and fetch the creator's profile, stats and video list. The data is shown only to that creator: Summary (followers, views, likes, best videos), Posts (all videos with metrics) and Reports (monthly report and media kit PDF). The creator can sync again at any time or click "Disconnect", which deletes the token immediately. We never post content, send messages or change anything on TikTok. Data is never sold or shared with third parties.

## Bagian 2. Video demo

Ketentuan TikTok: format MP4 atau MOV, maksimal 50 MB per video, alurnya harus utuh dari awal sampai data tampil, dan direkam di **kreatorku.my.id** (domain yang sama dengan Website URL).

Persiapan:
- Pakai laptop. Rekam layar penuh dengan QuickTime: File → New Screen Recording.
- Siapkan akun TikTok yang terdaftar sebagai **Sandbox / target user**.
- Kalau TikTok kamu sudah tersambung di Kreatorku, klik **Putuskan** dulu supaya alur login terekam dari awal.
- Bahasa dashboard boleh Indonesia. Kalau mau lebih aman, ganti ke English di Pengaturan → Bahasa.
- Tidak perlu suara. Gerakkan mouse pelan dan tahan 2–3 detik di tiap layar.

Naskah (target 1,5–3 menit):

| # | Yang direkam | Yang ditunjukkan ke reviewer |
|---|---|---|
| 1 | Buka `kreatorku.my.id`, kolom alamat terlihat jelas | Domain sama dengan Website URL |
| 2 | Klik **Masuk**, login dengan email | Pengguna punya akun Kreatorku sendiri |
| 3 | Menu kiri → **Impor data** → kartu **Hubungkan akun** → klik **Hubungkan TikTok** | Titik masuk Login Kit |
| 4 | Halaman izin TikTok terbuka. Tahan 3 detik supaya daftar izin terbaca, lalu klik **Authorize / Izinkan** | Semua scope yang diminta terlihat |
| 5 | Kembali ke Kreatorku. Kartu TikTok menampilkan foto profil, @username, "sinkron baru saja" | `user.info.basic` + `user.info.profile` |
| 6 | Menu **Ringkasan**: arahkan mouse ke angka followers, likes, jumlah video | `user.info.stats` |
| 7 | Menu **Postingan**: tampilkan daftar video dengan views, suka, komentar, bagikan. Klik salah satu video | `video.list` |
| 8 | Kembali ke **Ringkasan**: tunjukkan grafik video terbaik | `video.list` dipakai untuk analisis |
| 9 | Menu **Laporan**: buka laporan bulanan atau media kit | Data dipakai untuk laporan milik kreator |
| 10 | **Impor data** → klik **Putuskan** di kartu TikTok, konfirmasi | Pengguna bisa mencabut akses, token dihapus |
| 11 | Buka `kreatorku.my.id/privasi`, gulir ke bagian TikTok | Kebijakan privasi menyebut data TikTok |

Kalau file video lebih dari 50 MB, potong jadi 2 video (langkah 1–6 dan 7–11), atau kecilkan di QuickTime: File → Export As → 1080p.

## Bagian 3. Kirim

1. Upload video di bagian **Demo video**.
2. Klik **Submit for review**.
3. Review biasanya selesai dalam beberapa hari kerja. Kalau ditolak, salin alasan penolakannya ke Claude untuk diperbaiki.
