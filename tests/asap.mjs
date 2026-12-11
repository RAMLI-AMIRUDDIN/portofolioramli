// Uji asap: buka halaman utama di desktop dan HP, pastikan tidak ada galat, tidak meluber ke samping,
// dan PDF CV tiap gaya bisa dibuat. Butuh server berjalan (BASE_URL, bawaan http://localhost:3000).
// Jalankan: npm run build && npm start, lalu di terminal lain: npm run test:asap
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const PAGES = ["/", "/pencapaian", "/buku", "/pembicara", "/galeri", "/media", "/cv", "/cv?gaya=modern", "/bagikan", "/cari?q=guru", "/entri/seed-0", "/masuk", "/masuk/sandi-baru", "/pencapaian?jenis=paten", "/buku?tampilan=kisi", "/halaman-tidak-ada"];
const STYLES = ["klasik", "modern", "ats", "instansi"];
const IGNORE = [/_vercel\/insights/, /Failed to load resource/];

const fails = [];
const fail = (m) => {
  fails.push(m);
  console.log(`  GAGAL: ${m}`);
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const [name, viewport] of [
  ["desktop", { width: 1280, height: 800 }],
  ["hp", { width: 390, height: 800 }],
]) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !IGNORE.some((r) => r.test(m.text())) && errors.push(m.text()));
  for (const path of PAGES) {
    errors.length = 0;
    // Tunggu halaman selesai dimuat, lalu beri waktu tenang. Tidak memakai "networkidle" saja:
    // prefetch tautan Next.js di latar belakang kadang tidak pernah dilaporkan selesai oleh Chromium tanpa layar.
    const res = await page.goto(BASE + path, { waitUntil: "load" });
    await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
    const status = res?.status() ?? 0;
    const want = path === "/halaman-tidak-ada" ? 404 : 200;
    if (status !== want) fail(`${name} ${path}: status ${status}, seharusnya ${want}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    if (overflow) fail(`${name} ${path}: halaman meluber ke samping`);
    if (errors.length) fail(`${name} ${path}: galat konsol: ${errors.join(" | ")}`);
    if (!(await page.locator("h1").count())) fail(`${name} ${path}: tidak ada judul h1`);
    console.log(`  ok ${name} ${path}`);
  }
  await ctx.close();
}

// PDF CV
const api = await (await browser.newContext()).request;
for (const g of STYLES) {
  const r = await api.get(`${BASE}/unduh/lengkap?gaya=${g}`, { headers: { "User-Agent": "Mozilla/5.0 uji-asap" } });
  const body = await r.body();
  if (r.status() !== 200 || !body.subarray(0, 5).toString().startsWith("%PDF")) fail(`PDF gaya ${g}: status ${r.status()}`);
  else console.log(`  ok PDF ${g} (${Math.round(body.length / 1024)} KB)`);
}
// Rute yang harus menolak tanpa data yang sah
for (const [path, want] of [
  ["/foto/abcdefghijklmnopqrstuvwxyz", 404],
  ["/bukti/abcdefghijklmnopqrstuvwxyz", 404],
  ["/cv-khusus/" + "0".repeat(48), 404],
  ["/unduh/tidak-ada", 404],
  ["/admin/kartu/pdf", 403],
  ["/admin/kartu/gambar", 403],
]) {
  const r = await api.get(BASE + path);
  if (r.status() !== want) fail(`${path}: status ${r.status()}, seharusnya ${want}`);
  else console.log(`  ok ${path} → ${want}`);
}

await browser.close();
if (fails.length) {
  console.log(`\n${fails.length} masalah ditemukan.`);
  process.exit(1);
}
console.log("\nSemua uji asap lulus.");
