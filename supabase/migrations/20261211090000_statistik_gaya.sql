-- Statistik per gaya PDF dan gaya bawaan untuk tautan CV khusus
alter table public.cv_downloads
  add column if not exists style text not null default 'klasik'
  check (style in ('klasik', 'modern', 'ats', 'instansi'));

alter table public.share_links
  add column if not exists style text not null default 'klasik'
  check (style in ('klasik', 'modern', 'ats', 'instansi'));

-- shared_cv kini juga mengembalikan gaya tautan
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
    'style', l.style,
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
