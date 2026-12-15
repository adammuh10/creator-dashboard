-- Perangkat yang login = sesi login asli di Supabase, bukan perkiraan dari browser.
-- Jalankan sekali di Supabase → SQL Editor → New query → Run. Aman dijalankan ulang.

-- Daftar sesi milik pengguna yang sedang login. Sesi yang tidak dipakai lebih dari
-- 30 hari diakhiri sekalian (biasanya browser yang datanya sudah terhapus).
create or replace function public.sesi_saya()
returns table (id uuid, user_agent text, dibuat timestamptz, aktif timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.sessions s
  where s.user_id = auth.uid()
    and greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'UTC') < now() - interval '30 days';
  return query
    select s.id, s.user_agent, s.created_at,
           greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'UTC')
    from auth.sessions s
    where s.user_id = auth.uid()
      and (s.not_after is null or s.not_after > now())
    order by 4 desc;
end;
$$;
revoke all on function public.sesi_saya() from public, anon;
grant execute on function public.sesi_saya() to authenticated;

-- Akhiri satu sesi milik sendiri (tombol "Keluarkan"). Perangkat itu otomatis keluar.
create or replace function public.akhiri_sesi(sid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where id = sid and user_id = auth.uid();
$$;
revoke all on function public.akhiri_sesi(uuid) from public, anon;
grant execute on function public.akhiri_sesi(uuid) to authenticated;
