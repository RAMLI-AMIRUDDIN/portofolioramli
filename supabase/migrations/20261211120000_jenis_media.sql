-- Jenis entri baru: liputan media, video YouTube, berita, podcast, wawancara
alter type public.entry_kind add value if not exists 'media';
