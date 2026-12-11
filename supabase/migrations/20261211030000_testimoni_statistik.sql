-- Testimoni sebagai jenis entri baru, dan pencatatan unduhan CV.

alter type public.entry_kind add value if not exists 'testimoni';

-- Tampilkan bagian testimoni di beranda (sebelum formulir undangan)
update public.profile
set sections = '["sorotan","garis_waktu","buku","pembicara","praktik_baik","karya_digital","sertifikasi","testimoni","undangan"]'::jsonb
where id = 1 and not sections ? 'testimoni';

alter table public.profile alter column sections set default
  '["sorotan","garis_waktu","buku","pembicara","praktik_baik","karya_digital","sertifikasi","testimoni","undangan"]'::jsonb;

-- Catatan unduhan CV: pengunjung hanya bisa menambah, hanya admin yang membaca
create table public.cv_downloads (
  id bigint generated always as identity primary key,
  version_slug text not null check (version_slug ~ '^[a-z0-9-]{1,60}$'),
  created_at timestamptz not null default now()
);
create index cv_downloads_created_idx on public.cv_downloads (created_at desc);

alter table public.cv_downloads enable row level security;
grant insert on public.cv_downloads to anon, authenticated;
grant select on public.cv_downloads to authenticated;

create policy "unduhan dicatat siapa saja" on public.cv_downloads for insert to anon, authenticated
  with check (exists (select 1 from public.cv_versions v where v.slug = version_slug and v.is_public));
create policy "unduhan dibaca admin" on public.cv_downloads for select to authenticated
  using ((select private.is_admin()));
