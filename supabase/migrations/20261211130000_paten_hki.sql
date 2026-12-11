-- Jenis entri baru: paten dan hak kekayaan intelektual (hak cipta, desain industri, merek)
alter type public.entry_kind add value if not exists 'paten';
-- Nomor pendaftaran/pencatatan (nomor paten, nomor pencatatan hak cipta, dll.)
alter table public.entries add column if not exists doc_number text check (doc_number is null or char_length(doc_number) <= 80);
