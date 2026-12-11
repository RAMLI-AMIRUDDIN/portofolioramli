# Portofolio dan CV Online

Situs portofolio pribadi: profil, riwayat, pencapaian dengan foto, rak buku, daftar kegiatan narasumber,
CV per tujuan yang bisa diunduh sebagai PDF, kode QR untuk berbagi, dan formulir undangan narasumber.
Dikelola lewat panel `/admin` (masuk dengan email dan kata sandi di `/masuk`).

**Teknologi:** Next.js 15, Supabase (database, login, penyimpanan foto), Vercel (hosting).

## Struktur

| Folder | Isi |
|---|---|
| `app/(site)` | Halaman publik: beranda, pencapaian, buku, pembicara, riwayat hidup, bagikan |
| `app/admin` | Panel kelola: entri, foto, profil, versi CV, undangan, unduh CV lengkap, cadangan |
| `app/unduh/[versi]` | PDF CV publik per versi |
| `lib/pdf` | Tata letak PDF dan font |
| `supabase/migrations` | Skema database dan aturan keamanan (RLS) |
| `supabase/seed.sql` | Data awal dari CV 2022 (dibuat dari `data/seed.json`) |
| `private/` | Data pribadi untuk diimpor sekali. **Tidak ikut ke GitHub.** |

## Menyiapkan dari awal

1. **Supabase:** buat proyek (region Singapore). Jalankan berurutan di SQL Editor:
   semua file di `supabase/migrations/` sesuai urutan nama, lalu `supabase/seed.sql`, lalu `private/data-pribadi.sql`.
2. **Akun pengelola:** di Supabase > Authentication > Users, klik *Add user* dengan email pribadi dan kata sandi, centang *Auto Confirm User*.
   Lalu jalankan: `insert into private.admins (user_id) select id from auth.users where email = 'EMAIL_ANDA';`
3. **Tutup pendaftaran:** Authentication > Sign In / Providers > matikan *Allow new users to sign up*.
4. **Alamat login:** Authentication > URL Configuration > *Site URL* = alamat Vercel Anda. Login memakai email + kata sandi.
5. **Vercel:** impor repo ini, isi variabel dari `.env.example`, lalu deploy.

## Fitur

- Beranda: profil, sorotan, garis waktu, rak buku, narasumber, praktik baik, karya digital, sertifikasi, testimoni, formulir undangan.
- Entri dengan tautan bukti (Drive) diberi tanda **Berbukti**.
- CV per tujuan (Lengkap, Guru, Penulis, Trainer) sebagai PDF; versi dengan data pribadi hanya dari panel.
- Kode QR, pratinjau tautan WhatsApp, dan data terstruktur untuk mesin pencari.
- Statistik: jumlah unduhan CV di panel; kunjungan halaman lewat Vercel Web Analytics (aktifkan di tab *Analytics* proyek Vercel).
- Foto profil ikut tampil di PDF CV.
- Pencarian di halaman Pencapaian dan Pembicara; tombol bagikan di setiap halaman entri.
- Testimoni: tambahkan sebagai entri jenis *Testimoni* (judul = nama pemberi, uraian = isi), hanya dengan izin pemberinya.

## Mengubah data awal

Edit `data/seed.json`, lalu `node scripts/seed-sql.mjs` untuk membuat ulang `supabase/seed.sql`.
Setelah situs berjalan, semua perubahan dilakukan dari panel `/admin`.

## Tautan CV khusus

**Kelola > Tautan CV**: buat tautan rahasia ke satu versi CV untuk lembaga tertentu. Tautan memuat entri berlabel *dibagikan*,
bisa memuat data pribadi, punya masa berlaku, mencatat berapa kali dibuka, dan bisa dicabut.

## Email pemberitahuan undangan (opsional)

1. Daftar gratis di resend.com memakai email pengelola, buat API key.
2. Di Vercel > Settings > Environment Variables tambahkan `RESEND_API_KEY` dan `NOTIFY_EMAIL` (email yang sama), lalu Redeploy.

Tanpa ini, undangan tetap tersimpan dan tampil di **Kelola > Undangan**.

## Lupa kata sandi

Buka Supabase > SQL Editor, jalankan (ganti kata sandinya):

```sql
update auth.users
set encrypted_password = extensions.crypt('KataSandiSementara-123', extensions.gen_salt('bf'))
where email = 'conselor12.bk@gmail.com';
```

Lalu masuk di `/masuk` dengan kata sandi itu dan segera ganti lewat **Kelola > Kata sandi**.

## Tema

Pilih di **Kelola > Profil > Tema tampilan**: Modern, Elegan, Akademik, Rumah, atau Ruang. Seluruh halaman publik, gambar pratinjau tautan,
dan warna PDF CV ikut berganti. Tema Modern dan Akademik punya versi gelap: otomatis mengikuti perangkat, atau dipilih pengunjung
lewat tombol mode warna di kepala halaman.

## Pratinjau lokal

```bash
npm install
npm run dev
```

Tanpa `.env.local`, situs memakai `data/seed.json` sehingga tampilan bisa dicoba; panel admin dan formulir aktif setelah Supabase disetel.

## Pengujian

```bash
npm run test:unit                  # tes unit pengurai impor (lib/import.ts)
npm run build && npm start         # lalu di terminal lain:
npm run test:asap                  # uji asap halaman utama, HP/desktop, dan PDF CV tiap gaya
```

Keduanya juga berjalan otomatis di GitHub Actions (`.github/workflows/uji.yml`) setiap push ke `main`.

## Penyimpanan Google Drive (foto dan cadangan)

Foto situs dan cadangan data tersimpan di Google Drive akun **conselor12.bk@gmail.com**, folder **Portofolio Ramli**,
lewat Google Apps Script (`apps-script/Kode.gs`). Script yang sama membuat cadangan setiap Senin dini hari
(26 cadangan terakhir disimpan) dan membuka situs setiap 2 hari agar database Supabase gratis tidak berhenti.

Pemasangan (sekali):
1. Buka script.google.com dengan akun conselor12.bk@gmail.com → **Proyek baru** → tempel isi `apps-script/Kode.gs` → Simpan.
2. Pilih fungsi **setup** → **Jalankan** → izinkan akses → salin TOKEN dari **Log eksekusi**.
3. **Terapkan → Deployment baru → Aplikasi web**: *Jalankan sebagai* **Saya**, *Yang memiliki akses* **Siapa saja** → salin URL.
4. Vercel > Settings > Environment Variables: `GAS_URL` (URL tadi), `DRIVE_TOKEN` (token tadi),
   `SUPABASE_SECRET_KEY` (Supabase > Project Settings > API Keys > Secret keys) → **Redeploy**.
5. Uji: di Apps Script jalankan **ujiCadangan**; berkas cadangan muncul di folder *Portofolio Ramli/Cadangan*.

Cadangan manual tetap bisa diunduh dari **Kelola > Unduh CV lengkap > Cadangan data (JSON)**.
