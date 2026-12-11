-- Cadangan otomatis (kunci rahasia / service_role) hanya perlu membaca.
grant usage on schema public to service_role;
grant select on public.profile, public.profile_private, public.entries, public.media,
  public.cv_versions, public.invitations, public.share_links, public.cv_downloads to service_role;
