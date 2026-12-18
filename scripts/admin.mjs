/**
 * Призначити адміністратора за поштою: npm run admin -- name@example.com
 * Людина має спершу хоч раз увійти на сайт (щоб акаунт існував).
 * Працює з локальною базою або з Turso, якщо задані TURSO_DATABASE_URL / TURSO_AUTH_TOKEN.
 */
import { createClient } from "@libsql/client";

const email = (process.argv[2] ?? "").trim().toLowerCase();
const revoke = process.argv.includes("--revoke");
if (!email.includes("@")) {
  console.error("Вкажи пошту: npm run admin -- name@example.com [--revoke]");
  process.exit(1);
}
const db = process.env.TURSO_DATABASE_URL
  ? createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN })
  : createClient({ url: "file:data/wemolod.db", timeout: 5000 });

const user = (await db.execute({ sql: "SELECT id FROM users WHERE email = ?", args: [email] })).rows[0];
const res = await db.execute({ sql: "UPDATE users SET role = ? WHERE email = ?", args: [revoke ? "user" : "admin", email] });
if (res.rowsAffected === 0) {
  console.error(`Користувача ${email} не знайдено. Спершу увійди на сайт з цією поштою.`);
  process.exit(1);
}
await db.execute({
  sql: "INSERT INTO audit_log (actor_id, action, target, meta, created_at) VALUES (NULL, 'user.role', ?, ?, ?)",
  args: [user.id, JSON.stringify({ role: revoke ? "user" : "admin", via: "script" }), new Date().toISOString()],
});
console.log(revoke ? `Права адміна знято: ${email}` : `Готово: ${email} тепер адміністратор.`);
