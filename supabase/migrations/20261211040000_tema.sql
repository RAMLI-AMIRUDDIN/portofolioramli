-- Pilihan tema tampilan situs
alter table public.profile
  add column if not exists theme text not null default 'modern'
  check (theme in ('modern', 'elegan', 'akademik'));
