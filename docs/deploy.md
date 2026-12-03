# Menaruh Creator Dashboard di website

Kode website ada di `web/`. Urutannya: database (Supabase) → hosting (Vercel)
→ domain. Semua paket yang dipakai punya paket gratis untuk mulai.

## 1. Database dan login: Supabase (± 10 menit)

1. Daftar di supabase.com → **New project**. Region: **Southeast Asia (Singapore)**.
2. **SQL Editor → New query**, tempel isi `supabase/schema.sql`, lalu **Run**.
3. **Authentication → Providers**:
   - Email: aktif (bawaan). Biarkan "Confirm email" menyala.
   - Google (opsional): buat OAuth Client di Google Cloud Console, isi Client ID dan Secret,
     lalu isi `NEXT_PUBLIC_AUTH_GOOGLE=1` di Vercel supaya tombol Google muncul.
4. **Authentication → URL Configuration**:
   - Site URL: `https://domainmu.id`
   - Redirect URLs: `https://domainmu.id/**` dan `http://localhost:3000/**`
5. Tombol **Connect** → App Frameworks → Next.js (atau **Project Settings → API Keys**):
   salin **Project URL** dan **publishable key** (`sb_publishable_...`).
   Kunci ini memang boleh ada di browser; keamanan data dijaga aturan RLS di
   skema. Jangan pernah memakai secret / `service_role` key di website.

## 2. Hosting: Vercel (± 5 menit)

1. Daftar di vercel.com dengan akun GitHub.
2. **Add New → Project** → pilih repo `creator-dashboard`.
3. **Root Directory: `web`**. Framework terdeteksi otomatis (Next.js).
   Versi Node dikunci ke 22.x lewat `engines` di `web/package.json`
   (Node 26 bawaan Vercel gagal mendeteksi Next.js).
4. **Environment Variables** (lihat `web/.env.example`):

   | Nama | Isi |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key (`sb_publishable_...`) |
   | `NEXT_PUBLIC_SITE_URL` | `https://domainmu.id` |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | email kontak |
   | `NEXT_PUBLIC_PRIVACY_EMAIL` | email untuk urusan data pribadi |

5. **Deploy**. Setiap push ke `main` otomatis memperbarui website.

Tanpa dua kunci Supabase, website tetap jalan di **mode demo** (tanpa login,
data tersimpan di browser).

## 3. Domain

1. Beli domain (mis. di Niagahoster, Rumahweb, atau registrar `.id` lain).
2. Vercel → Project → **Settings → Domains** → tambahkan `domainmu.id` dan `www.domainmu.id`.
3. Di registrar, isi DNS sesuai petunjuk Vercel (biasanya record `A` ke IP
   Vercel untuk domain utama dan `CNAME` `cname.vercel-dns.com` untuk `www`).
4. HTTPS aktif otomatis. Perbarui `NEXT_PUBLIC_SITE_URL` dan Site URL di Supabase.

## 4. Sebelum dibuka untuk umum

- [ ] Kebijakan Privasi dan Syarat Layanan dicek ahli hukum (draf ada di `/privasi` dan `/syarat`).
- [ ] Email kontak dan email privasi aktif.
- [ ] Pendaftaran PSE lingkup privat di Komdigi (lewat OSS, gratis).
- [ ] Prosedur dan template pemberitahuan kebocoran data (3 × 24 jam).
- [ ] Coba daftar, verifikasi email, lupa sandi, hapus akun di domain asli.
- [ ] Pasang pembayaran langganan (Midtrans/Xendit) sebelum menjual paket Pro.

## Yang sudah ada vs tahap berikutnya

Sudah ada: landing page, daftar/masuk/lupa sandi (email dan Google), semua
menu dashboard, data isian pengguna tersimpan per akun (`user_state`), hapus
akun, halaman legal, SEO dasar, header keamanan, CI di GitHub.

Impor data: pengguna baru mulai dari kosong. File CSV/Excel dari TikTok Studio,
Meta Business Suite (Instagram dan Facebook), dan YouTube Studio dibaca di
browser, kolomnya dikenali otomatis (judul kolom Inggris maupun Indonesia),
lalu disimpan di akun (`user_state`: `imp-posts`, `imp-daily`, `imp-aud`).
Grafik memakai 90 hari terakhir dari tanggal terbaru di data impor.

Tahap berikutnya:
1. Sumber penonton, retensi, dan jam aktif followers (perlu contoh file ekspor asli).
2. Pembayaran langganan Pro.
3. Saran mingguan dipoles AI (opsional) dan baca screenshot insight.
