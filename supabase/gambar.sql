-- Tempat file gambar (sampul konten, foto profil). Jalankan sekali di
-- Supabase → SQL Editor. Aman dijalankan ulang.
-- File bisa dilihat lewat alamatnya (nama file acak dan panjang), tapi hanya
-- pemiliknya yang bisa mengunggah, melihat daftar, dan menghapus isi foldernya.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gambar', 'gambar', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "gambar: lihat milik sendiri" on storage.objects;
create policy "gambar: lihat milik sendiri" on storage.objects for select to authenticated
  using (bucket_id = 'gambar' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "gambar: unggah milik sendiri" on storage.objects;
create policy "gambar: unggah milik sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'gambar' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "gambar: hapus milik sendiri" on storage.objects;
create policy "gambar: hapus milik sendiri" on storage.objects for delete to authenticated
  using (bucket_id = 'gambar' and (storage.foldername(name))[1] = auth.uid()::text);
