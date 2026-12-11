// Membuat supabase/seed.sql dari data/seed.json (hanya data publik).
// Jalankan: node scripts/seed-sql.mjs
import { readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../data/seed.json", import.meta.url), "utf8"));
const q = (v) => (v === undefined || v === null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${(a ?? []).map(q).join(",")}]::text[]`;
const toDate = (v) => {
  if (!v) return "null";
  if (/^\d{4}$/.test(v)) return q(`${v}-01-01`);
  if (/^\d{4}-\d{2}$/.test(v)) return q(`${v}-01`);
  return q(v);
};

const p = data.profile;
let sql = `-- Dibuat otomatis dari data/seed.json\n\n`;
sql += `insert into public.profile (id, full_name, short_name, headline, summary, city, email_public)
values (1, ${q(p.full_name)}, ${q(p.short_name)}, ${q(p.headline)}, ${q(p.summary)}, ${q(p.city)}, ${q(p.email_public)})
on conflict (id) do update set full_name = excluded.full_name, short_name = excluded.short_name,
  headline = excluded.headline, summary = excluded.summary, city = excluded.city, email_public = excluded.email_public;\n\n`;

sql += `insert into public.entries (kind, title, institution, category, level, start_date, end_date, date_precision, is_current, description, publisher, isbn, pub_status, tags, featured, sort_order) values\n`;
sql += data.entries
  .map((e, i) =>
    `(${q(e.kind)}, ${q(e.title)}, ${q(e.institution)}, ${q(e.category)}, ${q(e.level)}, ${toDate(e.start)}, ${toDate(e.end)}, ${q(e.precision ?? "year")}, ${e.is_current ? "true" : "false"}, ${q(e.description)}, ${q(e.publisher)}, ${q(e.isbn)}, ${e.kind === "publikasi" ? q(e.pub_status ?? "terbit") : "null"}, ${arr(e.tags)}, ${e.featured ? "true" : "false"}, ${i})`
  )
  .join(",\n");
sql += ";\n\n";

sql += `insert into public.cv_versions (slug, name, description, tags, sort_order) values\n`;
sql += data.cv_versions.map((v, i) => `(${q(v.slug)}, ${q(v.name)}, ${q(v.description)}, ${arr(v.tags)}, ${i})`).join(",\n");
sql += "\non conflict (slug) do nothing;\n";

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
console.log(`seed.sql: ${data.entries.length} entri, ${data.cv_versions.length} versi CV`);
