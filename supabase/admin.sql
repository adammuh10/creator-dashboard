-- Kreatorku: link daftar sekali pakai, halaman Admin, dan batas perangkat per akun.
-- Jalankan di Supabase → SQL Editor → New query → Run. Aman dijalankan ulang.
--
-- Setelah itu jadikan akunmu admin. Ganti EMAIL_KAMU dengan email login kamu, lalu Run:
--   insert into public.admin (user_id) select id from auth.users where email = 'EMAIL_KAMU' on conflict do nothing;
--
-- Cara kerjanya:
-- * Akun baru hanya bisa dibuat lewat link /daftar/baru?k=... yang dibuat di halaman Admin.
--   Satu link = satu akun. Begitu dipakai, link mati (berlaku juga untuk daftar lewat API atau Google).
-- * Akun yang dibuat dari SQL Editor atau lewat "Invite user" di dasbor Supabase tidak dicek.
--   "Add user" di dasbor Supabase ikut ditolak; pakai link dari halaman Admin saja.
-- * Tiap akun maksimal login di N perangkat (bawaan 2, bisa diubah di halaman Admin).
--   Perangkat paling lama diminta keluar saat perangkat baru membuka dashboard.
--   Akun admin dan akun demo tidak dibatasi.

-- 1. Tabel. Semua hanya bisa dibaca/diubah lewat fungsi di bawah (RLS aktif tanpa policy).
create table if not exists public.admin (
  user_id uuid primary key references auth.users (id) on delete cascade,
  dibuat timestamptz not null default now()
);

create table if not exists public.undangan (
  id uuid primary key default gen_random_uuid(),
  token text unique, -- isi ?k= di link daftar; kosong untuk akun lama yang ditandai sah
  nama text not null default '',
  email_pembeli text not null default '',
  kontak text not null default '',
  no_order text not null default '',
  catatan text not null default '',
  dibuat timestamptz not null default now(),
  dibuat_oleh uuid references auth.users (id) on delete set null,
  dicabut timestamptz,
  -- diisi saat akun dibuat (sebelum baris akunnya ada), jadi pemeriksaannya ditunda sampai akhir transaksi
  dipakai_oleh uuid references auth.users (id) on delete set null deferrable initially deferred,
  dipakai_pada timestamptz,
  email_akun text,
  perangkat_pertama text,
  sah_manual boolean not null default false
);
create unique index if not exists undangan_order_unik on public.undangan (lower(no_order)) where dicabut is null and no_order <> '';
create unique index if not exists undangan_akun_unik on public.undangan (dipakai_oleh) where dipakai_oleh is not null;

create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  admin_id uuid references auth.users (id) on delete set null,
  aksi text not null,
  undangan_id uuid references public.undangan (id) on delete cascade,
  user_id uuid, -- sengaja tanpa relasi: riwayat tetap ada walau akunnya dihapus
  detail text not null default ''
);
create index if not exists admin_log_undangan on public.admin_log (undangan_id);
create index if not exists admin_log_user on public.admin_log (user_id);

create table if not exists public.setelan_admin (
  kunci text primary key,
  nilai text not null
);
insert into public.setelan_admin (kunci, nilai) values ('maks_perangkat', '2'), ('kuota_early_bird', '100') on conflict do nothing;

alter table public.admin enable row level security;
alter table public.undangan enable row level security;
alter table public.admin_log enable row level security;
alter table public.setelan_admin enable row level security;
revoke all on public.admin, public.undangan, public.admin_log, public.setelan_admin from anon, authenticated;

-- 2. Pembantu
create or replace function public.saya_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin where user_id = auth.uid());
$$;
revoke all on function public.saya_admin() from public, anon;
grant execute on function public.saya_admin() to authenticated;

create or replace function public._wajib_admin()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admin where user_id = auth.uid()) then
    raise exception 'bukan_admin' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public._wajib_admin() from public, anon, authenticated;

create or replace function public._catat(p_aksi text, p_undangan uuid, p_user uuid, p_detail text default '')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_log (admin_id, aksi, undangan_id, user_id, detail)
  values (auth.uid(), p_aksi, p_undangan, p_user, coalesce(p_detail, ''));
$$;
revoke all on function public._catat(text, uuid, uuid, text) from public, anon, authenticated;

create or replace function public._token()
returns text
language sql
set search_path = ''
as $$
  select replace(gen_random_uuid()::text, '-', '');
$$;
revoke all on function public._token() from public, anon, authenticated;

-- 3. Penjaga pendaftaran: akun baru wajib membawa link yang masih berlaku.
create or replace function public.jaga_pendaftaran()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text := nullif(trim(new.raw_user_meta_data ->> 'undangan'), '');
  u uuid;
begin
  -- dibuat dari SQL Editor, atau diundang dari dasbor Supabase (butuh kunci rahasia): tidak dicek
  if session_user in ('postgres', 'supabase_admin') or new.invited_at is not null then
    return new;
  end if;
  if new.raw_user_meta_data ? 'undangan' then
    new.raw_user_meta_data := new.raw_user_meta_data - 'undangan';
  end if;
  if k is null then
    raise exception 'undangan_wajib';
  end if;
  update public.undangan
     set dipakai_oleh = new.id, dipakai_pada = now(), email_akun = new.email
   where token = k and dicabut is null and dipakai_pada is null
  returning id into u;
  if u is null then
    raise exception 'undangan_tidak_berlaku';
  end if;
  insert into public.admin_log (aksi, undangan_id, user_id, detail) values ('dipakai', u, new.id, coalesce(new.email, ''));
  return new;
end;
$$;
revoke all on function public.jaga_pendaftaran() from public, anon, authenticated;

drop trigger if exists jaga_pendaftaran on auth.users;
create trigger jaga_pendaftaran before insert on auth.users
  for each row execute function public.jaga_pendaftaran();

-- Status link untuk halaman daftar: ok, dipakai, dicabut, tidak_ada.
create or replace function public.cek_undangan(k text)
returns text
language sql
security definer
set search_path = ''
as $$
  select coalesce((
    select case when x.dipakai_pada is not null then 'dipakai' when x.dicabut is not null then 'dicabut' else 'ok' end
    from public.undangan x
    where x.token = k and length(coalesce(k, '')) >= 16
  ), 'tidak_ada');
$$;
revoke all on function public.cek_undangan(text) from public;
grant execute on function public.cek_undangan(text) to anon, authenticated;

-- 4. Batas perangkat. Dipanggil dashboard tiap kali dibuka: sesi login paling lama (selain sesi ini)
--    diakhiri kalau jumlahnya melebihi batas, dan perangkatnya diminta keluar.
create or replace function public.rapikan_sesi()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  sid text := auth.jwt() ->> 'session_id';
  maks int;
  dihapus text[];
begin
  if uid is null then
    return 0;
  end if;
  -- bukti untuk admin: perangkat yang pertama kali login setelah daftar
  update public.undangan x
     set perangkat_pertama = (select s.user_agent from auth.sessions s where s.user_id = uid order by s.created_at limit 1)
   where x.dipakai_oleh = uid and x.perangkat_pertama is null;
  if exists (select 1 from public.admin a where a.user_id = uid)
     or (select u.raw_user_meta_data ->> 'demo' from auth.users u where u.id = uid) = 'true' then
    return 0;
  end if;
  select case when nilai ~ '^[0-9]+$' then greatest(1, nilai::int) end into maks from public.setelan_admin where kunci = 'maks_perangkat';
  maks := coalesce(maks, 2);
  with lebih as (
    select s.id from auth.sessions s
    where s.user_id = uid and (s.not_after is null or s.not_after > now())
    order by (s.id::text = sid) desc, s.created_at desc
    offset maks
  ), hapus as (
    delete from auth.sessions s using lebih where s.id = lebih.id returning s.id
  )
  select coalesce(array_agg(hapus.id::text), '{}') into dihapus from hapus;
  if cardinality(dihapus) > 0 then
    update public.user_state
       set value = value || '{"keluar": true, "alasan": "batas"}'::jsonb
     where user_id = uid and key like 'perangkat:%' and value ->> 'sid' = any (dihapus);
  end if;
  return cardinality(dihapus);
end;
$$;
revoke all on function public.rapikan_sesi() from public, anon;
grant execute on function public.rapikan_sesi() to authenticated;

-- 5. Fungsi halaman Admin. Semuanya menolak kalau yang memanggil bukan admin.
create or replace function public.admin_ringkasan()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  return jsonb_build_object(
    'pembeli', (select count(*) from public.undangan x where not x.sah_manual and x.dicabut is null),
    'link_aktif', (select count(*) from public.undangan x where x.dicabut is null and x.dipakai_pada is null and x.token is not null),
    'akun', (select count(*) from auth.users),
    'tanpa_pembelian', (
      select count(*) from auth.users u
      where not exists (select 1 from public.undangan x where x.dipakai_oleh = u.id)
        and not exists (select 1 from public.admin a where a.user_id = u.id)
        and coalesce(u.raw_user_meta_data ->> 'demo', '') <> 'true'),
    'nonaktif', (select count(*) from auth.users u where u.banned_until > now()),
    'maks_perangkat', (select s.nilai from public.setelan_admin s where s.kunci = 'maks_perangkat'),
    'kuota_early_bird', (select s.nilai from public.setelan_admin s where s.kunci = 'kuota_early_bird')
  );
end;
$$;

-- Satu daftar berisi semua link pembelian dan semua akun (termasuk akun tanpa link).
-- saring: semua, belum_dipakai, terpakai, dicabut, tanpa_pembelian, nonaktif
create or replace function public.admin_daftar(cari text default '', saring text default 'semua')
returns table (
  undangan_id uuid, token text, nama text, email_pembeli text, kontak text, no_order text, catatan text,
  dibuat timestamptz, dicabut timestamptz, dipakai_pada timestamptz, sah_manual boolean, perangkat_pertama text,
  user_id uuid, email_akun text, akun_dibuat timestamptz, email_dikonfirmasi timestamptz, login_terakhir timestamptz,
  nonaktif boolean, jumlah_perangkat int, peran text, status text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  q text := '%' || lower(trim(coalesce(cari, ''))) || '%';
begin
  perform public._wajib_admin();
  return query
  with semua as (
    select x.id as undangan_id, x.token, x.nama, x.email_pembeli, x.kontak, x.no_order, x.catatan,
           x.dibuat, x.dicabut, x.dipakai_pada, x.sah_manual, x.perangkat_pertama,
           u.id as user_id, coalesce(u.email::text, x.email_akun) as email_akun, u.created_at as akun_dibuat,
           u.email_confirmed_at as email_dikonfirmasi, u.last_sign_in_at as login_terakhir,
           coalesce(u.banned_until > now(), false) as nonaktif
    from public.undangan x
    left join auth.users u on u.id = x.dipakai_oleh
    union all
    select null::uuid, null::text, coalesce(u.raw_user_meta_data ->> 'nama', ''), ''::text, ''::text, ''::text, ''::text,
           null::timestamptz, null::timestamptz, null::timestamptz, false, null::text,
           u.id, u.email::text, u.created_at, u.email_confirmed_at, u.last_sign_in_at,
           coalesce(u.banned_until > now(), false)
    from auth.users u
    where not exists (select 1 from public.undangan x where x.dipakai_oleh = u.id)
  ), lengkap as (
    select s.*,
           (select count(*)::int from auth.sessions z where z.user_id = s.user_id and (z.not_after is null or z.not_after > now())) as jumlah_perangkat,
           case when exists (select 1 from public.admin a where a.user_id = s.user_id) then 'admin'
                when (select uu.raw_user_meta_data ->> 'demo' from auth.users uu where uu.id = s.user_id) = 'true' then 'demo'
           end as peran
    from semua s
  ), berstatus as (
    select l.*,
           case when l.undangan_id is null then coalesce(l.peran, 'tanpa_pembelian')
                when l.dicabut is not null then 'dicabut'
                when l.dipakai_pada is null then 'belum_dipakai'
                when l.user_id is null then 'akun_dihapus'
                else 'terpakai'
           end as status
    from lengkap l
  )
  select b.* from berstatus b
  where (q = '%%' or lower(concat_ws(' ', b.nama, b.email_pembeli, b.email_akun, b.kontak, b.no_order, b.catatan)) like q)
    and (saring = 'semua'
         or (saring = 'nonaktif' and b.nonaktif)
         or (saring = 'terpakai' and b.status in ('terpakai', 'akun_dihapus'))
         or b.status = saring)
  order by coalesce(b.dipakai_pada, b.dibuat, b.akun_dibuat) desc
  limit 300;
end;
$$;

-- Perangkat yang sedang login di satu akun.
create or replace function public.admin_sesi(p_user uuid)
returns table (id uuid, user_agent text, dibuat timestamptz, aktif timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform public._wajib_admin();
  return query
    select s.id, s.user_agent, s.created_at, greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'UTC')
    from auth.sessions s
    where s.user_id = p_user and (s.not_after is null or s.not_after > now())
    order by 4 desc;
end;
$$;

-- Riwayat satu link / akun.
create or replace function public.admin_riwayat(p_undangan uuid, p_user uuid)
returns table (waktu timestamptz, aksi text, detail text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform public._wajib_admin();
  return query
    select g.waktu, g.aksi, g.detail from public.admin_log g
    where (p_undangan is not null and g.undangan_id = p_undangan) or (p_user is not null and g.user_id = p_user)
    order by g.waktu desc
    limit 100;
end;
$$;

create or replace function public._cek_order(p_order text, p_kecuali uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if trim(coalesce(p_order, '')) <> '' and exists (
    select 1 from public.undangan x
    where lower(x.no_order) = lower(trim(p_order)) and x.dicabut is null and x.id is distinct from p_kecuali
  ) then
    raise exception 'order_sudah_ada';
  end if;
end;
$$;
revoke all on function public._cek_order(text, uuid) from public, anon, authenticated;

-- Buat link baru untuk satu pembeli. Hasil: {id, token}.
create or replace function public.admin_buat_link(p_nama text, p_email text, p_kontak text, p_order text, p_catatan text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := public._token();
  i uuid;
begin
  perform public._wajib_admin();
  perform public._cek_order(p_order, null);
  insert into public.undangan (token, nama, email_pembeli, kontak, no_order, catatan, dibuat_oleh)
  values (t, trim(coalesce(p_nama, '')), lower(trim(coalesce(p_email, ''))), trim(coalesce(p_kontak, '')),
          trim(coalesce(p_order, '')), trim(coalesce(p_catatan, '')), auth.uid())
  returning id into i;
  perform public._catat('buat_link', i, null, '');
  return jsonb_build_object('id', i, 'token', t);
end;
$$;

-- Ubah data pembeli (nama, email, kontak, no. order, catatan).
create or replace function public.admin_ubah(p_id uuid, p_nama text, p_email text, p_kontak text, p_order text, p_catatan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  perform public._cek_order(p_order, p_id);
  update public.undangan
     set nama = trim(coalesce(p_nama, '')), email_pembeli = lower(trim(coalesce(p_email, ''))), kontak = trim(coalesce(p_kontak, '')),
         no_order = trim(coalesce(p_order, '')), catatan = trim(coalesce(p_catatan, ''))
   where id = p_id;
  perform public._catat('ubah', p_id, null, '');
end;
$$;

-- Cabut link yang belum dipakai (mis. refund sebelum daftar).
create or replace function public.admin_cabut(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  update public.undangan set dicabut = now() where id = p_id and dicabut is null and dipakai_pada is null;
  if not found then
    raise exception 'tidak_bisa_dicabut';
  end if;
  perform public._catat('cabut', p_id, null, '');
end;
$$;

-- Ganti link yang belum dipakai dengan link baru (link lama langsung mati). Hasil: {id, token}.
create or replace function public.admin_ganti_link(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.undangan;
  t text := public._token();
  i uuid;
begin
  perform public._wajib_admin();
  select * into r from public.undangan where id = p_id for update;
  if r.id is null or r.dipakai_pada is not null or r.sah_manual then
    raise exception 'sudah_dipakai';
  end if;
  update public.undangan set dicabut = coalesce(dicabut, now()) where id = p_id;
  perform public._cek_order(r.no_order, null);
  insert into public.undangan (token, nama, email_pembeli, kontak, no_order, catatan, dibuat_oleh)
  values (t, r.nama, r.email_pembeli, r.kontak, r.no_order, r.catatan, auth.uid())
  returning id into i;
  perform public._catat('ganti_link', p_id, null, 'diganti link baru');
  perform public._catat('buat_link', i, null, 'pengganti link lama');
  return jsonb_build_object('id', i, 'token', t);
end;
$$;

-- Hidupkan lagi link yang terpakai oleh akun salah ketik email: akun yang belum pernah
-- dikonfirmasi dan belum pernah login itu dihapus, lalu link yang sama bisa dipakai lagi.
-- Juga untuk link yang akunnya sudah dihapus pemiliknya.
create or replace function public.admin_pulihkan(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.undangan;
  u auth.users;
begin
  perform public._wajib_admin();
  select * into r from public.undangan where id = p_id for update;
  if r.id is null or r.dipakai_pada is null or r.sah_manual or r.token is null then
    raise exception 'tidak_bisa_dipulihkan';
  end if;
  if r.dipakai_oleh is not null then
    select * into u from auth.users where id = r.dipakai_oleh;
    if u.email_confirmed_at is not null or u.last_sign_in_at is not null then
      raise exception 'akun_sudah_dipakai';
    end if;
    delete from auth.users where id = r.dipakai_oleh;
  end if;
  update public.undangan
     set dipakai_oleh = null, dipakai_pada = null, email_akun = null, perangkat_pertama = null, dicabut = null
   where id = p_id;
  perform public._catat('pulihkan', p_id, r.dipakai_oleh, coalesce(r.email_akun, ''));
end;
$$;

-- Konfirmasi email secara manual (email konfirmasi tidak sampai).
create or replace function public.admin_konfirmasi_email(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  update auth.users set email_confirmed_at = now() where id = p_user and email_confirmed_at is null;
  perform public._catat('konfirmasi_email', null, p_user, '');
end;
$$;

-- Nonaktifkan / aktifkan lagi akun. Saat dinonaktifkan semua perangkatnya ikut keluar.
create or replace function public.admin_set_aktif(p_user uuid, p_aktif boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  if p_user = auth.uid() or exists (select 1 from public.admin a where a.user_id = p_user) then
    raise exception 'tidak_boleh';
  end if;
  update auth.users set banned_until = case when p_aktif then null else now() + interval '100 years' end where id = p_user;
  if not p_aktif then
    delete from auth.sessions where user_id = p_user;
  end if;
  perform public._catat(case when p_aktif then 'aktifkan' else 'nonaktifkan' end, null, p_user, '');
end;
$$;

-- Keluarkan akun dari semua perangkat.
create or replace function public.admin_keluarkan_semua(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  delete from auth.sessions where user_id = p_user;
  update public.user_state set value = value || '{"keluar": true, "alasan": "admin"}'::jsonb
   where user_id = p_user and key like 'perangkat:%';
  perform public._catat('keluarkan_semua', null, p_user, '');
end;
$$;

-- Akun lama yang dibuat sebelum ada link (mis. tim sendiri, pembeli awal): tandai sah dengan catatan.
create or replace function public.admin_tandai_sah(p_user uuid, p_nama text, p_order text, p_catatan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  i uuid;
begin
  perform public._wajib_admin();
  if exists (select 1 from public.undangan x where x.dipakai_oleh = p_user) then
    raise exception 'sudah_tercatat';
  end if;
  perform public._cek_order(p_order, null);
  insert into public.undangan (nama, email_pembeli, no_order, catatan, dibuat_oleh, dipakai_oleh, dipakai_pada, email_akun, sah_manual)
  select coalesce(nullif(trim(p_nama), ''), u.raw_user_meta_data ->> 'nama', ''), coalesce(u.email, ''), trim(coalesce(p_order, '')),
         trim(coalesce(p_catatan, '')), auth.uid(), u.id, u.created_at, u.email, true
  from auth.users u where u.id = p_user
  returning id into i;
  perform public._catat('tandai_sah', i, p_user, '');
end;
$$;

-- Ubah setelan: maks_perangkat (1-10), kuota_early_bird.
create or replace function public.admin_atur(p_kunci text, p_nilai text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._wajib_admin();
  if p_kunci = 'maks_perangkat' and p_nilai ~ '^([1-9]|10)$' then null;
  elsif p_kunci = 'kuota_early_bird' and p_nilai ~ '^[0-9]{1,6}$' then null;
  else raise exception 'setelan_tidak_valid';
  end if;
  insert into public.setelan_admin (kunci, nilai) values (p_kunci, p_nilai)
  on conflict (kunci) do update set nilai = excluded.nilai;
  perform public._catat('atur_' || p_kunci, null, null, p_nilai);
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_ringkasan()', 'admin_daftar(text, text)', 'admin_sesi(uuid)', 'admin_riwayat(uuid, uuid)',
    'admin_buat_link(text, text, text, text, text)', 'admin_ubah(uuid, text, text, text, text, text)',
    'admin_cabut(uuid)', 'admin_ganti_link(uuid)', 'admin_pulihkan(uuid)', 'admin_konfirmasi_email(uuid)',
    'admin_set_aktif(uuid, boolean)', 'admin_keluarkan_semua(uuid)', 'admin_tandai_sah(uuid, text, text, text)',
    'admin_atur(text, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
