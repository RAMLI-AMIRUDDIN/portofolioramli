-- Foto sudah pindah ke Google Drive; bucket Storage "media" kosong dan tidak dipakai.
-- Bucket hanya bisa dihapus lewat Storage API/dasbor, jadi di sini akses ditutup saja.
drop policy if exists "media diunggah admin" on storage.objects;
drop policy if exists "media dibaca admin" on storage.objects;
drop policy if exists "media ditimpa admin" on storage.objects;
drop policy if exists "media dihapus admin" on storage.objects;
update storage.buckets set public = false where id = 'media';
