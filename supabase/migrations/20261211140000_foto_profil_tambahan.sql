-- Foto profil tambahan yang bergulir di beranda: [{ "path": "drive:…", "jpg": "drive:…" }], maks 8
alter table public.profile add column if not exists photo_extra jsonb not null default '[]'::jsonb
  check (jsonb_typeof(photo_extra) = 'array' and jsonb_array_length(photo_extra) <= 8);
