-- Creator Dashboard: skema database Supabase.
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.

-- 1. Data yang diisi pengguna (konten, ide, kerja sama, invoice, rate card,
--    data penagih, preferensi). Satu baris per kunci per pengguna.
create table if not exists public.user_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- 2. Data insight hasil impor (dipakai tahap berikutnya untuk grafik asli).
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube')),
  external_id text,
  title text,
  format text,
  published_at timestamptz,
  duration_sec int,
  metrics jsonb not null default '{}'::jsonb, -- views, reach, likes, comments, shares, saves, dll.
  imported_at timestamptz not null default now(),
  unique (user_id, platform, external_id)
);

create table if not exists public.imports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null,
  file_name text not null,
  row_count int not null,
  created_at timestamptz not null default now()
);

-- 3. Keamanan: setiap baris hanya bisa dibaca dan diubah pemiliknya.
alter table public.user_state enable row level security;
alter table public.posts enable row level security;
alter table public.imports enable row level security;

drop policy if exists "pemilik" on public.user_state;
create policy "pemilik" on public.user_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "pemilik" on public.posts;
create policy "pemilik" on public.posts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "pemilik" on public.imports;
create policy "pemilik" on public.imports for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Izin tabel untuk pengguna yang login. Proyek Supabase baru tidak lagi
-- memberi izin ini otomatis; tanpa ini simpan data gagal dengan kode 42501.
grant select, insert, update, delete on public.user_state, public.posts, public.imports to authenticated;

-- 4. Hapus akun sendiri (dipanggil dari Akun dan /hapus-akun). Semua tabel
--    di atas ikut terhapus karena "on delete cascade".
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 5. Tempat file gambar (sampul, foto profil): lihat supabase/gambar.sql

-- 6. Daftar perangkat yang login (sesi asli): lihat supabase/perangkat.sql
