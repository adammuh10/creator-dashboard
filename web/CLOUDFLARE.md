# Hosting di Cloudflare Workers (gratis)

Aplikasi dibangun dengan OpenNext (`@opennextjs/cloudflare`). Setiap push ke `main` otomatis di-build dan dideploy oleh **Workers Builds**. Database, login, dan gambar tetap di Supabase.

## 1. Sambungkan repo (sekali saja)

1. Masuk ke dash.cloudflare.com → **Workers & Pages** → **Create application** → **Import a repository**.
2. Pilih akun GitHub, lalu repo `creator-dashboard`. Yang menyambungkan harus admin repo.
3. Isi pengaturan proyek:
   - **Project name**: `creator-dashboard` (harus sama dengan `name` di `wrangler.jsonc`)
   - **Root directory** / path (di Advanced settings): `web`
   - **Build command**: `npx opennextjs-cloudflare build`
   - **Deploy command**: `npx opennextjs-cloudflare deploy`
4. **Build variables** (dipakai saat build, nilainya publik, salin dari Vercel → Settings → Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_AUTH_GOOGLE` (kalau login Google aktif)
   - `NEXT_PUBLIC_SITE_URL` (alamat situs: `https://kreatorku.my.id`)
   - `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_PRIVACY_EMAIL`, `NEXT_PUBLIC_LINK_BELI` (kalau dipakai)
5. **Save and Deploy**.

## 2. Rahasia server (runtime)

Worker → **Settings** → **Variables and Secrets** → **Add**, pilih tipe **Secret**:

- `CONNECT_SECRET` — harus sama dengan yang di Vercel, kalau tidak akun TikTok/IG yang sudah tersambung perlu disambungkan ulang
- `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
- `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_CONFIG_ID`
- `MASUKAN_EMAIL` (opsional)

Jangan pernah menaruh nilai rahasia di repo atau chat. `keep_vars: true` di `wrangler.jsonc` menjaga variabel dashboard agar tidak terhapus saat deploy.

## 3. Supabase dan login platform

- Supabase → **Authentication** → **URL Configuration** → **Redirect URLs**: tambahkan `https://<alamat-situs>/**`.
- Setelah benar-benar pindah: ganti **Site URL** ke alamat baru (dipakai di email undangan dan reset sandi).
- TikTok/Meta for Developers: tambahkan redirect `https://<alamat-situs>/api/connect/tiktok/callback` dan `/api/connect/instagram/callback`.

## 4. Domain sendiri: `kreatorku.my.id`

1. Cloudflare → **Add a domain** → `kreatorku.my.id` → paket **Free**. Catat 2 nameserver yang diberikan.
2. Di tempat beli domain: ganti nameserver ke 2 nameserver Cloudflare tadi (matikan DNSSEC kalau aktif). Tunggu sampai Cloudflare bilang **Active**.
3. Worker `creator-dashboard` → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `kreatorku.my.id`.
4. Worker → **Settings** → **Build** → variabel `NEXT_PUBLIC_SITE_URL` = `https://kreatorku.my.id`, lalu build ulang.
5. Supabase → **Authentication** → **URL Configuration**: Site URL `https://kreatorku.my.id`, tambah Redirect URL `https://kreatorku.my.id/**` (yang lama biarkan dulu).
6. Meta for Developers: App Domains `kreatorku.my.id`; Privacy `/privasi`, Terms `/syarat`, Data deletion `/hapus-akun`; Valid OAuth Redirect URIs `https://kreatorku.my.id/api/connect/instagram/callback`.
7. TikTok for Developers: Redirect URI `https://kreatorku.my.id/api/connect/tiktok/callback`; Terms dan Privacy ke `/syarat` dan `/privasi`.
8. Google Cloud → OAuth consent: Authorized domain `kreatorku.my.id`, homepage dan link privasi/syarat. Redirect URI Google **tidak** diubah (tetap milik Supabase).

Login tersimpan per alamat, jadi pengguna perlu masuk lagi sekali di domain baru (datanya ikut dari server). Cache tepi (`lib/cache-tepi.ts`) baru bekerja di domain sendiri, tidak di `*.workers.dev`.

## Uji di komputer

```bash
npm run cf:preview
```

Batas paket gratis: ukuran worker 3 MB terkompresi (sekarang ±2 MB), 100.000 request per hari.
