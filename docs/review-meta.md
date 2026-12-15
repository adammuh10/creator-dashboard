# Review aplikasi Meta / Instagram (Kreatorku)

Tujuan: aplikasi Meta kita bisa **Live**, supaya semua kreator bisa klik "Hubungkan Instagram", bukan hanya akun yang punya peran di aplikasi.

Semua dikerjakan di **developers.facebook.com → My Apps → aplikasi Kreatorku**. Teks bahasa Inggris di bawah tinggal disalin ke form, karena reviewer Meta membaca bahasa Inggris.

---

## Bagian 0. Pindahkan alamat ke kreatorku.my.id (wajib sebelum review)

1. **App settings → Basic**:
   - **App domains**: `kreatorku.my.id`
   - **Privacy Policy URL**: `https://kreatorku.my.id/privasi`
   - **Terms of Service URL**: `https://kreatorku.my.id/syarat`
   - **User data deletion**: pilih *Data deletion instructions URL*, isi `https://kreatorku.my.id/hapus-akun`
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
| `pages_show_list` (kalau Meta mewajibkan) | — | Menemukan akun Instagram yang terhubung ke Page |

### Penjelasan per izin (kolom "How will your app use this permission?")

**instagram_basic / instagram_business_basic**
> Kreatorku is an analytics dashboard for content creators. We use this permission to read the connected Instagram professional account's username, profile picture, follower count, media count and the list of the creator's own posts (caption, media type, permalink, timestamp, like and comment counts). This data is shown only to the creator who connected the account: on the "Connected accounts" card, the Summary page (followers and best posts) and the Posts page (all posts with their metrics). We never publish, edit or delete content.

**instagram_manage_insights / instagram_business_manage_insights**
> We use this permission to read insights for the creator's own professional account and posts: views, reach, saves, shares and total interactions per post, account-level views, reach, interactions and follows for the last 7, 14, 30, 60 and 90 days, and follower demographics (age, gender, city, country) plus online follower hours. These numbers power the Summary page (period totals and charts), the Audience page (demographics map and best posting hours) and the monthly report / media kit the creator downloads and shares with brands. Data is only visible to that creator and is never sold or shared with third parties. Disconnecting removes the access token immediately, and all data is deleted when the creator deletes their account.

**pages_show_list** (kalau diminta)
> Used only during login to find the Instagram professional account linked to the Facebook Page the creator selects, so we can read that account's insights. We do not read or manage Page content.

## Bagian 3. Akun tes untuk reviewer

Reviewer Meta harus bisa masuk ke Kreatorku.

1. Buat akun Kreatorku khusus reviewer, misalnya `review@kreatorku.my.id`, lewat halaman daftar. Kata sandinya **jangan dikirim ke Claude**, langsung tulis di form Meta.
2. Di form review bagian **App verification / Testing instructions**, tempel:

> 1. Open https://kreatorku.my.id/masuk and sign in with the test account below.
> 2. In the left menu open "Impor data" (Import data). In the "Hubungkan akun" (Connect accounts) card, click "Hubungkan Instagram" (Connect Instagram).
> 3. Log in with any Instagram professional (Business or Creator) account and approve the permissions.
> 4. You return to Kreatorku and sync starts automatically (about 20–40 seconds). Then open "Ringkasan" (Summary) to see account totals per period, "Postingan" (Posts) for per-post insights, and "Audiens" (Audience) for follower demographics.
> 5. "Putuskan" (Disconnect) on the Instagram card removes the token immediately.
> The interface can be switched to English in "Pengaturan" (Settings) → Language.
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

## Bagian 5. Kirim

1. **App Review → Permissions and features**: klik **Request advanced access** untuk tiap izin di Bagian 2, isi penjelasan dan unggah video.
2. Isi **Testing instructions** (Bagian 3).
3. **Submit for review**. Biasanya selesai dalam 1–2 minggu.
4. Setelah disetujui, ubah **App Mode** dari Development ke **Live** (sakelar di bagian atas dashboard aplikasi).
5. Kalau ditolak, salin alasan penolakannya ke Claude untuk diperbaiki.
