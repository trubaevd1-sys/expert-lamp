/**
 * Резервна копія бази → data/backups/wemolod-РРРР-ММ-ДДTгг-хх-сс.db (лишаються 14 найновіших).
 *   npm run db:backup
 * Локальну базу копіює цілісно навіть під час роботи сайту, онлайн-базу Turso — таблиця за таблицею.
 * У копії персональні дані: не викладай її нікуди. Відновлення — у README.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

const KEEP = 14;
const dir = path.join("data", "backups");
const remote = process.env.TURSO_DATABASE_URL;
if (!remote && !fs.existsSync("data/wemolod.db")) {
  console.error("✖ Бази data/wemolod.db ще немає: спершу запусти сайт");
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
const file = path.join(dir, `wemolod-${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}.db`);
const tmp = file + ".part";
fs.rmSync(tmp, { force: true });

const src = remote
  ? createClient({ url: remote, authToken: process.env.TURSO_AUTH_TOKEN, intMode: "bigint" })
  : createClient({ url: "file:data/wemolod.db", timeout: 5000 });
if (!remote) {
  await src.execute({ sql: "VACUUM INTO ?", args: [tmp] });
} else {
  const dst = createClient({ url: `file:${tmp}` });
  await dst.execute("PRAGMA foreign_keys = OFF");
  const tx = await src.transaction("read"); // один зліпок для всіх таблиць
  const schema = (await tx.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream%' AND name NOT LIKE 'libsql_%' ORDER BY type = 'table' DESC")).rows;
  for (const s of schema) await dst.execute(String(s.sql));
  for (const s of schema.filter((x) => x.type === "table")) {
    const { rows, columns } = await tx.execute(`SELECT * FROM "${s.name}"`);
    const sql = `INSERT INTO "${s.name}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
    for (let i = 0; i < rows.length; i += 200) await dst.batch(rows.slice(i, i + 200).map((r) => ({ sql, args: columns.map((_, j) => r[j]) })), "write");
  }
  tx.close();
  dst.close();
}
src.close();

const check = createClient({ url: `file:${tmp}` });
const ok = (await check.execute("PRAGMA integrity_check")).rows[0][0];
const n = (t) => check.execute(`SELECT COUNT(*) FROM ${t}`).then((r) => Number(r.rows[0][0]));
const [opps, users] = [await n("opportunities"), await n("users")];
check.close();
if (ok !== "ok") {
  console.error("✖ Копія пошкоджена:", ok);
  process.exit(1);
}
fs.chmodSync(tmp, 0o600);
fs.renameSync(tmp, file);
const old = fs.readdirSync(dir).filter((f) => /^wemolod-.*\.db$/.test(f)).sort().slice(0, -KEEP);
for (const f of old) fs.rmSync(path.join(dir, f));
console.log(`✓ ${file}: можливостей ${opps}, користувачів ${users}`);
