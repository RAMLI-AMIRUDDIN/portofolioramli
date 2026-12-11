-- Satu policy SELECT per tabel (saran kinerja Supabase), tanpa mengubah siapa boleh melihat apa.

-- entries
drop policy if exists "entri publik dibaca" on public.entries;
drop policy if exists "entri dibaca admin" on public.entries;
create policy "entri dibaca" on public.entries for select to anon, authenticated
  using ((status = 'published' and visibility = 'publik') or (select private.is_admin()));

-- media
drop policy if exists "media publik dibaca" on public.media;
drop policy if exists "media dikelola admin" on public.media;
create policy "media dibaca" on public.media for select to anon, authenticated
  using (
    exists (select 1 from public.entries e
            where e.id = media.entry_id and e.status = 'published' and e.visibility = 'publik')
    or (select private.is_admin())
  );
create policy "media ditambah admin" on public.media for insert to authenticated
  with check ((select private.is_admin()));
create policy "media diubah admin" on public.media for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "media dihapus admin" on public.media for delete to authenticated
  using ((select private.is_admin()));

-- cv_versions
drop policy if exists "versi cv publik dibaca" on public.cv_versions;
drop policy if exists "versi cv dikelola admin" on public.cv_versions;
create policy "versi cv dibaca" on public.cv_versions for select to anon, authenticated
  using (is_public or (select private.is_admin()));
create policy "versi cv ditambah admin" on public.cv_versions for insert to authenticated
  with check ((select private.is_admin()));
create policy "versi cv diubah admin" on public.cv_versions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "versi cv dihapus admin" on public.cv_versions for delete to authenticated
  using ((select private.is_admin()));
