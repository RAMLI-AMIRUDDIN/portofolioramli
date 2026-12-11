/**
 * PENYIMPANAN GOOGLE DRIVE — Portofolio Ramli
 *
 * Dipasang di akun conselor12.bk@gmail.com. Tugasnya:
 *   1. Menyimpan, mengambil, dan menghapus foto situs di folder Drive "Portofolio Ramli/Foto".
 *   2. Membuat cadangan data mingguan (Senin dini hari) ke "Portofolio Ramli/Cadangan".
 *   3. Membuka situs setiap 2 hari agar database Supabase gratis tidak berhenti.
 *
 * Cara pasang (sekali saja):
 *   a. script.google.com → Proyek baru → hapus isi Code.gs → tempel seluruh isi file ini → Simpan.
 *   b. Pilih fungsi "setup" di bilah atas → Jalankan → izinkan akses.
 *      Lihat "Log eksekusi": salin TOKEN yang muncul.
 *   c. Terapkan → Deployment baru → Jenis: Aplikasi web
 *      Jalankan sebagai: Saya | Yang memiliki akses: Siapa saja → Terapkan → salin URL aplikasi web.
 *   d. Di Vercel isi GAS_URL (URL tadi) dan DRIVE_TOKEN (token tadi), lalu Redeploy.
 *
 * Bila suatu saat kode ini diganti: Terapkan → Kelola deployment → Edit (ikon pensil)
 * → Versi: Versi baru → Terapkan. URL tetap sama.
 */

const SITE = 'https://portofolioramli.vercel.app';
const ROOT = 'Portofolio Ramli';
const TAG = 'portofolio-ramli';        // penanda berkas milik situs; berkas lain tidak bisa dibuka lewat script ini
const SIMPAN_CADANGAN = 26;            // jumlah cadangan mingguan yang disimpan (± 6 bulan)

/** Jalankan sekali setelah menempel kode. Aman dijalankan ulang. */
function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('TOKEN')) {
    p.setProperty('TOKEN', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  folder_(['Foto']);
  folder_(['Cadangan']);

  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cadangkan').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(3).create();
  ScriptApp.newTrigger('jagaAktif').timeBased().everyDays(2).atHour(9).create();

  Logger.log('Folder Drive siap: "' + ROOT + '"');
  Logger.log('Salin TOKEN ini ke Vercel sebagai DRIVE_TOKEN:');
  Logger.log(p.getProperty('TOKEN'));
}

function token_() {
  return PropertiesService.getScriptProperties().getProperty('TOKEN');
}

function folder_(parts) {
  const root = DriveApp.getRootFolder();
  const found = root.getFoldersByName(ROOT);
  let f = found.hasNext() ? found.next() : root.createFolder(ROOT);
  parts.forEach(function (name) {
    const sub = f.getFoldersByName(name);
    f = sub.hasNext() ? sub.next() : f.createFolder(name);
  });
  return f;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: true, layanan: 'Penyimpanan Portofolio Ramli' });
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    const token = token_();
    if (!token || b.token !== token) return json_({ ok: false, error: 'Token tidak cocok' });

    if (b.action === 'upload') {
      const parts = ['Foto'].concat(
        String(b.folder || '').split('/').filter(function (x) { return /^[\w-]{1,80}$/.test(x); })
      );
      const blob = Utilities.newBlob(Utilities.base64Decode(b.data), b.mimeType || 'image/webp', b.name || 'foto');
      const file = folder_(parts).createFile(blob);
      file.setDescription(TAG);
      return json_({ ok: true, id: file.getId() });
    }

    if (b.action === 'get' || b.action === 'delete') {
      const ids = b.action === 'delete' ? [].concat(b.ids || []) : [b.id];
      if (b.action === 'get') {
        const file = DriveApp.getFileById(ids[0]);
        if (file.getDescription() !== TAG) return json_({ ok: false, error: 'Bukan berkas portofolio' });
        const blob = file.getBlob();
        return json_({ ok: true, mimeType: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) });
      }
      ids.forEach(function (id) {
        try {
          const file = DriveApp.getFileById(id);
          if (file.getDescription() === TAG) file.setTrashed(true);
        } catch (err) { /* berkas sudah tidak ada */ }
      });
      return json_({ ok: true });
    }

    return json_({ ok: false, error: 'Aksi tidak dikenal' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

/** Cadangan mingguan. Bila gagal, Google mengirim email pemberitahuan ke pemilik akun. */
function cadangkan() {
  const res = UrlFetchApp.fetch(SITE + '/api/cadangan', {
    headers: { 'x-token': token_() },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Cadangan gagal (' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 300));
  }
  const tanggal = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd');
  const f = folder_(['Cadangan']);
  f.createFile('cadangan-portofolio-' + tanggal + '.json', res.getContentText(), 'application/json');

  const files = [];
  const it = f.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(SIMPAN_CADANGAN).forEach(function (x) { x.setTrashed(true); });
}

/** Membuka halaman yang membaca database agar Supabase gratis tidak berhenti. */
function jagaAktif() {
  UrlFetchApp.fetch(SITE + '/cv', { muteHttpExceptions: true });
}

/** Uji manual: jalankan untuk membuat satu cadangan sekarang. */
function ujiCadangan() {
  cadangkan();
  Logger.log('Cadangan tersimpan di folder "' + ROOT + '/Cadangan".');
}
