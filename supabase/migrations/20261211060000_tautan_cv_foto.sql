-- Foto JPEG untuk PDF (PDF tidak mendukung WebP)
alter table public.profile add column if not exists photo_jpg_path text;

-- ---------------------------------------------------------------------------
-- Tautan CV khusus: tautan rahasia berbatas waktu ke satu versi CV.
-- Bisa memuat entri berlabel "dibagikan" dan, bila dipilih, data pribadi.
-- ---------------------------------------------------------------------------
create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (char_length(token) >= 32),
  label text not null check (char_length(label) between 1 and 120),
  version_slug text not null,
  include_private boolean not null default false,
  expires_at timestamptz,
  revoked boolean not null default false,
  view_count integer not null default 0,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.share_links enable row level security;
grant select, insert, update, delete on public.share_links to authenticated;
create policy "tautan dikelola admin" on public.share_links for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Membaca isi CV lewat token. SECURITY DEFINER agar pemegang tautan yang sah
-- bisa membaca entri "dibagikan" tanpa login; token diperiksa di dalam fungsi.
create or replace function private.shared_cv(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.share_links;
begin
  if p_token is null or char_length(p_token) < 32 then
    return null;
  end if;

  select * into l from public.share_links
  where token = p_token and not revoked and (expires_at is null or expires_at > now());
  if not found then
    return null;
  end if;

  update public.share_links set view_count = view_count + 1, last_viewed_at = now() where id = l.id;

  return jsonb_build_object(
    'label', l.label,
    'version', (select to_jsonb(v) from public.cv_versions v where v.slug = l.version_slug),
    'profile', (select to_jsonb(p) from public.profile p where p.id = 1),
    'private', case when l.include_private
                    then (select to_jsonb(pp) from public.profile_private pp where pp.id = 1) end,
    'entries', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.is_current desc, e.start_date desc nulls last, e.sort_order)
      from public.entries e
      where e.status = 'published' and e.visibility in ('publik', 'dibagikan')
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function private.shared_cv(text) from public;
grant execute on function private.shared_cv(text) to anon, authenticated;

create or replace function public.shared_cv(p_token text)
returns jsonb language sql volatile security invoker set search_path = ''
as $$ select private.shared_cv(p_token); $$;
grant execute on function public.shared_cv(text) to anon, authenticated;
