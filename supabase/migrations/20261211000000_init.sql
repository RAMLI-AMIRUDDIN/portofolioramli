-- Portofolio & CV Online: skema awal
-- Prinsip: RLS aktif di semua tabel; pengunjung hanya membaca data berstatus
-- 'published' dengan visibilitas 'publik'; semua perubahan hanya oleh admin.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Admin tunggal
-- ---------------------------------------------------------------------------
create table private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- Pembungkus di skema publik agar aplikasi bisa bertanya "apakah saya admin?"
create or replace function public.am_i_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.is_admin(); $$;
grant execute on function public.am_i_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Tipe
-- ---------------------------------------------------------------------------
create type public.entry_kind as enum (
  'pendidikan', 'pengalaman', 'organisasi', 'pembicara', 'publikasi',
  'sertifikasi', 'penghargaan', 'kegiatan', 'praktik_baik', 'karya_digital', 'keahlian'
);
create type public.visibility as enum ('publik', 'dibagikan', 'privat');
create type public.pub_state as enum ('draft', 'published');
create type public.date_precision as enum ('year', 'month', 'day');

-- ---------------------------------------------------------------------------
-- Profil (satu baris)
-- ---------------------------------------------------------------------------
create table public.profile (
  id smallint primary key default 1 check (id = 1),
  full_name text not null,
  short_name text not null,
  headline text not null default '',
  summary text not null default '',
  city text not null default '',
  email_public text,
  photo_path text,
  links jsonb not null default '[]'::jsonb,
  sections jsonb not null default
    '["sorotan","garis_waktu","buku","pembicara","praktik_baik","karya_digital","sertifikasi","undangan"]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Data pribadi: tidak pernah terbaca publik
create table public.profile_private (
  id smallint primary key default 1 check (id = 1),
  phone text,
  email_other text,
  birth_place text,
  birth_date date,
  address_domicile text,
  address_ktp text,
  notes text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Entri riwayat & pencapaian (satu tabel, dibedakan oleh kind)
-- ---------------------------------------------------------------------------
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  kind public.entry_kind not null,
  title text not null check (char_length(title) between 1 and 400),
  slug text unique,
  institution text,
  location text,
  category text,
  level text,
  start_date date,
  end_date date,
  date_precision public.date_precision not null default 'year',
  is_current boolean not null default false,
  description text,
  publisher text,
  isbn text,
  pub_status text check (pub_status in ('terbit', 'proses')),
  url text,
  evidence_url text,
  cover_path text,
  tags text[] not null default '{}',
  featured boolean not null default false,
  visibility public.visibility not null default 'publik',
  status public.pub_state not null default 'published',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index entries_kind_idx on public.entries (kind, start_date desc);
create index entries_public_idx on public.entries (status, visibility);

-- Foto per entri (salinan terkompres di Storage; asli di Drive)
create table public.media (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  storage_path text not null,
  drive_url text,
  caption text,
  width integer,
  height integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index media_entry_idx on public.media (entry_id, sort_order);

-- Versi CV per tujuan
create table public.cv_versions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text,
  tags text[] not null default '{}',
  kinds public.entry_kind[] not null default '{}',
  is_public boolean not null default true,
  sort_order integer not null default 0
);

-- Undangan narasumber dari pengunjung
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  organization text check (char_length(organization) <= 200),
  contact text not null check (char_length(contact) between 5 and 160),
  event_date date,
  topic text check (char_length(topic) <= 300),
  message text check (char_length(message) <= 2000),
  status text not null default 'baru' check (status in ('baru', 'dibalas', 'selesai')),
  created_at timestamptz not null default now()
);

-- updated_at otomatis
create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profile_touch before update on public.profile
  for each row execute function private.touch_updated_at();
create trigger profile_private_touch before update on public.profile_private
  for each row execute function private.touch_updated_at();
create trigger entries_touch before update on public.entries
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table private.admins enable row level security;
alter table public.profile enable row level security;
alter table public.profile_private enable row level security;
alter table public.entries enable row level security;
alter table public.media enable row level security;
alter table public.cv_versions enable row level security;
alter table public.invitations enable row level security;

grant select on public.profile, public.entries, public.media, public.cv_versions to anon, authenticated;
grant insert on public.invitations to anon, authenticated;
grant select, insert, update, delete on public.profile, public.profile_private, public.entries,
  public.media, public.cv_versions, public.invitations to authenticated;

-- Profil: publik baca, admin kelola
create policy "profil dibaca semua" on public.profile for select to anon, authenticated using (true);
create policy "profil dikelola admin" on public.profile for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "profil dibuat admin" on public.profile for insert to authenticated
  with check ((select private.is_admin()));

-- Data pribadi: hanya admin
create policy "pribadi hanya admin" on public.profile_private for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Entri: publik hanya yang terbit & publik; admin semua
create policy "entri publik dibaca" on public.entries for select to anon, authenticated
  using (status = 'published' and visibility = 'publik');
create policy "entri dibaca admin" on public.entries for select to authenticated
  using ((select private.is_admin()));
create policy "entri ditambah admin" on public.entries for insert to authenticated
  with check ((select private.is_admin()));
create policy "entri diubah admin" on public.entries for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "entri dihapus admin" on public.entries for delete to authenticated
  using ((select private.is_admin()));

-- Media: mengikuti entrinya
create policy "media publik dibaca" on public.media for select to anon, authenticated
  using (exists (select 1 from public.entries e
                 where e.id = media.entry_id and e.status = 'published' and e.visibility = 'publik'));
create policy "media dikelola admin" on public.media for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Versi CV
create policy "versi cv publik dibaca" on public.cv_versions for select to anon, authenticated
  using (is_public);
create policy "versi cv dikelola admin" on public.cv_versions for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Undangan: siapa pun boleh mengirim, hanya admin membaca/mengubah
create policy "undangan dikirim siapa saja" on public.invitations for insert to anon, authenticated
  with check (status = 'baru');
create policy "undangan dibaca admin" on public.invitations for select to authenticated
  using ((select private.is_admin()));
create policy "undangan diubah admin" on public.invitations for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "undangan dihapus admin" on public.invitations for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Storage: bucket foto (publik dibaca, admin mengunggah/menimpa/menghapus)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "media diunggah admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.is_admin()));
create policy "media dibaca admin" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
create policy "media ditimpa admin" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.is_admin()))
  with check (bucket_id = 'media' and (select private.is_admin()));
create policy "media dihapus admin" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
