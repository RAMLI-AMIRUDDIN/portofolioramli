-- Tautan undangan testimoni: orang yang memegang tautan bisa mengirim testimoni,
-- yang masuk sebagai entri "testimoni" berstatus draf sampai disetujui admin.
create table public.testimonial_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (char_length(token) >= 32),
  label text not null check (char_length(label) between 1 and 120),
  expires_at timestamptz,
  revoked boolean not null default false,
  max_uses integer not null default 30 check (max_uses between 1 and 500),
  used_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.testimonial_links enable row level security;
grant select, insert, update, delete on public.testimonial_links to authenticated;
grant select on public.testimonial_links to service_role;
create policy "tautan testimoni dikelola admin" on public.testimonial_links for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Info tautan untuk halaman formulir (tanpa membuka token lain)
create or replace function private.testimonial_link_info(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('label', l.label)
  from public.testimonial_links l
  where l.token = p_token and not l.revoked
    and (l.expires_at is null or l.expires_at > now())
    and l.used_count < l.max_uses;
$$;

create or replace function private.submit_testimonial(p_token text, p_name text, p_role text, p_message text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.testimonial_links;
  n text := btrim(coalesce(p_name, ''));
  r text := nullif(btrim(coalesce(p_role, '')), '');
  m text := btrim(coalesce(p_message, ''));
begin
  if p_token is null or char_length(p_token) < 32 then return false; end if;
  if char_length(n) not between 2 and 120 then return false; end if;
  if r is not null and char_length(r) > 160 then return false; end if;
  if char_length(m) not between 20 and 1500 then return false; end if;

  select * into l from public.testimonial_links
  where token = p_token and not revoked
    and (expires_at is null or expires_at > now())
    and used_count < max_uses
  for update;
  if not found then return false; end if;

  update public.testimonial_links set used_count = used_count + 1 where id = l.id;

  insert into public.entries (kind, title, institution, description, visibility, status, tags)
  values ('testimoni', n, r, m, 'publik', 'draft', array['kiriman-publik']);
  return true;
end;
$$;

revoke all on function private.testimonial_link_info(text) from public;
revoke all on function private.submit_testimonial(text, text, text, text) from public;
grant execute on function private.testimonial_link_info(text) to anon, authenticated;
grant execute on function private.submit_testimonial(text, text, text, text) to anon, authenticated;

create or replace function public.testimonial_link_info(p_token text)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select private.testimonial_link_info(p_token); $$;
create or replace function public.submit_testimonial(p_token text, p_name text, p_role text, p_message text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select private.submit_testimonial(p_token, p_name, p_role, p_message); $$;
grant execute on function public.testimonial_link_info(text) to anon, authenticated;
grant execute on function public.submit_testimonial(text, text, text, text) to anon, authenticated;
