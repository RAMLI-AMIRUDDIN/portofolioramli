-- Dua tema baru: Rumah (terinspirasi Rumah Pendidikan) dan Ruang (terinspirasi Ruang GTK)
alter table public.profile drop constraint if exists profile_theme_check;
alter table public.profile add constraint profile_theme_check
  check (theme in ('modern', 'elegan', 'akademik', 'rumah', 'ruang'));
