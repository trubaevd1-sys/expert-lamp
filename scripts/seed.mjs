/**
 * Оновити можливості в базі з файлів content/opportunities/*.json.
 *   npm run db:seed            — додає нові файли, наявні записи не чіпає
 *   npm run db:seed -- --force — перезаписує записи з файлів (правки з адмінки для цих slug зникнуть)
 * Таблиці створює сам сайт при першому запуску; цей скрипт запускай після нього.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { opportunitySchema } from "../src/lib/schema.ts";

const force = process.argv.includes("--force");
const db = process.env.TURSO_DATABASE_URL
  ? createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN })
  : createClient({ url: "file:data/wemolod.db", timeout: 5000 });

const dir = path.join(process.cwd(), "content", "opportunities");
const now = new Date().toISOString();
let added = 0, updated = 0, skipped = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const parsed = opportunitySchema.safeParse(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  if (!parsed.success || `${parsed.data.slug}.json` !== f) {
    console.error(`✖ ${f}:`, parsed.success ? "slug має збігатися з назвою файлу" : parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    process.exit(1);
  }
  const o = parsed.data;
  const exists = (await db.execute({ sql: "SELECT 1 FROM opportunities WHERE slug = ?", args: [o.slug] })).rows.length > 0;
  if (exists && !force) { skipped++; continue; }
  await db.execute({
    sql: `INSERT INTO opportunities (slug, published, data, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, 'seed')
          ON CONFLICT(slug) DO UPDATE SET published = excluded.published, data = excluded.data, updated_at = excluded.updated_at, updated_by = 'seed'`,
    args: [o.slug, o.published ? 1 : 0, JSON.stringify(o), now, now],
  });
  if (exists) updated++;
  else added++;
}
console.log(`Додано: ${added}, оновлено: ${updated}, пропущено (вже є): ${skipped}`);
