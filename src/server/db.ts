/**
 * База даних: SQLite через libSQL.
 * Локально — файл data/wemolod.db (не потрапляє в git).
 * Онлайн — Turso: задай TURSO_DATABASE_URL і TURSO_AUTH_TOKEN у змінних середовища.
 *
 * Таблиці створюються автоматично при першому підключенні (MIGRATIONS нижче),
 * а можливості засіваються з content/opportunities/*.json, якщо таблиця порожня.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InValue } from "@libsql/client";
import { loadOpportunityFiles } from "@/lib/content";

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS opportunities (
     slug TEXT PRIMARY KEY,
     published INTEGER NOT NULL DEFAULT 0,
     data TEXT NOT NULL,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     updated_by TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS users (
     id TEXT PRIMARY KEY,
     email TEXT UNIQUE,
     phone TEXT UNIQUE,
     first_name TEXT NOT NULL DEFAULT '',
     last_name TEXT NOT NULL DEFAULT '',
     birth_date TEXT,
     gender TEXT,
     bio TEXT NOT NULL DEFAULT '',
     region TEXT,
     interests TEXT NOT NULL DEFAULT '[]',
     avatar BLOB,
     avatar_version INTEGER NOT NULL DEFAULT 0,
     role TEXT NOT NULL DEFAULT 'user',
     status TEXT NOT NULL DEFAULT 'active',
     onboarded INTEGER NOT NULL DEFAULT 0,
     terms_accepted_at TEXT,
     guardian_consent INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     last_login_at TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     user_agent TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS otp_codes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     channel TEXT NOT NULL,
     target TEXT NOT NULL,
     code_hash TEXT NOT NULL,
     ip_hash TEXT,
     attempts INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     used_at TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS otp_target ON otp_codes(target, created_at)`,
  `CREATE TABLE IF NOT EXISTS saved (
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     slug TEXT NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (user_id, slug)
   )`,
  `CREATE TABLE IF NOT EXISTS applications (
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     slug TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'planned',
     note TEXT NOT NULL DEFAULT '',
     checklist TEXT NOT NULL DEFAULT '[]',
     updated_at TEXT NOT NULL,
     PRIMARY KEY (user_id, slug)
   )`,
  `CREATE TABLE IF NOT EXISTS audit_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     actor_id TEXT,
     action TEXT NOT NULL,
     target TEXT,
     meta TEXT,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS link_checks (
     slug TEXT PRIMARY KEY,
     url TEXT NOT NULL,
     status INTEGER,
     ok INTEGER NOT NULL,
     error TEXT,
     checked_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS reports (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     slug TEXT NOT NULL,
     reason TEXT NOT NULL,
     text TEXT NOT NULL DEFAULT '',
     ip_hash TEXT,
     created_at TEXT NOT NULL,
     handled_at TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS reminder_log (
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     slug TEXT NOT NULL,
     kind TEXT NOT NULL,
     deadline TEXT NOT NULL,
     sent_at TEXT NOT NULL,
     PRIMARY KEY (user_id, slug, kind, deadline)
   )`,
  /* ---------- Спільнота ---------- */
  `CREATE TABLE IF NOT EXISTS posts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT,
     parent_id INTEGER,
     text TEXT NOT NULL,
     slug TEXT,
     hidden INTEGER NOT NULL DEFAULT 0,
     deleted INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id, id)`,
  `CREATE INDEX IF NOT EXISTS posts_parent ON posts(parent_id, id)`,
  `CREATE INDEX IF NOT EXISTS posts_slug ON posts(slug, id)`,
  `CREATE TABLE IF NOT EXISTS post_likes (
     post_id INTEGER NOT NULL,
     user_id TEXT NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (post_id, user_id)
   )`,
  `CREATE INDEX IF NOT EXISTS post_likes_user ON post_likes(user_id)`,
  `CREATE TABLE IF NOT EXISTS mentions (
     post_id INTEGER NOT NULL,
     user_id TEXT NOT NULL,
     PRIMARY KEY (post_id, user_id)
   )`,
  `CREATE INDEX IF NOT EXISTS mentions_user ON mentions(user_id)`,
  `CREATE TABLE IF NOT EXISTS follows (
     follower_id TEXT NOT NULL,
     followee_id TEXT NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (follower_id, followee_id)
   )`,
  `CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee_id)`,
  `CREATE TABLE IF NOT EXISTS blocks (
     blocker_id TEXT NOT NULL,
     blocked_id TEXT NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (blocker_id, blocked_id)
   )`,
  `CREATE INDEX IF NOT EXISTS blocks_blocked ON blocks(blocked_id)`,
  // user_a < user_b, тому розмова двох людей завжди одна; seen_* — id останнього прочитаного повідомлення
  `CREATE TABLE IF NOT EXISTS conversations (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_a TEXT NOT NULL,
     user_b TEXT NOT NULL,
     started_by TEXT NOT NULL,
     state TEXT NOT NULL DEFAULT 'request',
     seen_a INTEGER NOT NULL DEFAULT 0,
     seen_b INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     UNIQUE (user_a, user_b)
   )`,
  `CREATE INDEX IF NOT EXISTS conversations_b ON conversations(user_b)`,
  `CREATE TABLE IF NOT EXISTS messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     conversation_id INTEGER NOT NULL,
     user_id TEXT NOT NULL,
     text TEXT NOT NULL,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS messages_conv ON messages(conversation_id, id)`,
  `CREATE INDEX IF NOT EXISTS messages_user ON messages(user_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS content_reports (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     kind TEXT NOT NULL,
     target_id TEXT NOT NULL,
     author_id TEXT,
     reporter_id TEXT,
     reason TEXT NOT NULL,
     snapshot TEXT NOT NULL,
     created_at TEXT NOT NULL,
     handled_at TEXT,
     UNIQUE (kind, target_id, reporter_id)
   )`,
];

/** Нові колонки для баз, створених раніше. */
const COLUMNS: [table: string, column: string, def: string][] = [
  ["users", "reminders", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "username", "TEXT"],
  ["users", "username_at", "TEXT"],
  ["users", "dm_policy", "TEXT NOT NULL DEFAULT 'following'"],
  ["posts", "team", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "cover", "TEXT NOT NULL DEFAULT 'lime'"],
  ["users", "activity_seen_at", "TEXT"],
  ["users", "skills", "TEXT NOT NULL DEFAULT '[]'"],
  ["users", "last_username", "TEXT"], // попередній юзернейм: іншим його не віддаємо
  ["posts", "roles", "TEXT NOT NULL DEFAULT '[]'"],
  ["posts", "found", "INTEGER NOT NULL DEFAULT 0"],
  ["messages", "post_id", "INTEGER"],
];

let clientPromise: Promise<Client> | null = null;

function makeClient(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN, timeout: 5000 });
  fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  // timeout діє для кожного з'єднання: чекаємо, а не падаємо, якщо база зайнята
  return createClient({ url: "file:data/wemolod.db", timeout: 5000 });
}

async function init(): Promise<Client> {
  const c = makeClient();
  if (!process.env.TURSO_DATABASE_URL) {
    await c.execute("PRAGMA journal_mode = WAL");
  }
  await c.batch(MIGRATIONS, "write");
  for (const [table, column, def] of COLUMNS) {
    const has = async () => (await c.execute(`PRAGMA table_info(${table})`)).rows.some((r) => r.name === column);
    if (await has()) continue;
    try {
      await c.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
    } catch (e) {
      if (!(await has())) throw e; // інший процес міг додати колонку одночасно з нами
    }
  }
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS users_username ON users(username)");
  const { rows } = await c.execute("SELECT COUNT(*) AS n FROM opportunities");
  if (Number(rows[0].n) === 0) {
    const now = new Date().toISOString();
    const items = loadOpportunityFiles();
    await c.batch(
      items.map((o) => ({
        sql: "INSERT OR IGNORE INTO opportunities (slug, published, data, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, 'seed')",
        args: [o.slug, o.published ? 1 : 0, JSON.stringify(o), now, now],
      })),
      "write",
    );
  }
  return c;
}

export function db(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = init().catch((e) => {
      clientPromise = null;
      throw e;
    });
  }
  return clientPromise;
}

export async function q<T = Record<string, unknown>>(sql: string, args: InValue[] = []): Promise<T[]> {
  const c = await db();
  const res = await c.execute({ sql, args });
  return res.rows as unknown as T[];
}

export async function q1<T = Record<string, unknown>>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  return (await q<T>(sql, args))[0];
}

export async function run(sql: string, args: InValue[] = []) {
  const c = await db();
  return c.execute({ sql, args });
}

export async function audit(actorId: string | null, action: string, target?: string, meta?: unknown) {
  await run("INSERT INTO audit_log (actor_id, action, target, meta, created_at) VALUES (?, ?, ?, ?, ?)", [
    actorId,
    action,
    target ?? null,
    meta === undefined ? null : JSON.stringify(meta),
    new Date().toISOString(),
  ]);
  // журнал зберігаємо не довше року (див. Політику конфіденційності)
  await run("DELETE FROM audit_log WHERE created_at < ?", [new Date(Date.now() - 365 * 86400_000).toISOString()]);
}

/**
 * Прибирає все, що людина залишила у спільноті. Дописи, на які відповіли інші, лишаються
 * порожньою позначкою «видалено», щоб чужі відповіді не зникли.
 * Блокування й авторство скарг не чіпаємо: інакше досить вийти й повернутися, щоб знову писати
 * тому, хто тебе заблокував, або поскаржитися на те саме вдруге.
 */
export function communityPurge(userId: string): { sql: string; args: InValue[] }[] {
  const mine = [userId];
  return [
    { sql: "DELETE FROM post_likes WHERE user_id = ?1 OR post_id IN (SELECT id FROM posts WHERE user_id = ?1)", args: mine },
    { sql: "DELETE FROM mentions WHERE user_id = ?1 OR post_id IN (SELECT id FROM posts WHERE user_id = ?1)", args: mine },
    { sql: "UPDATE posts SET user_id = NULL, text = '', slug = NULL, deleted = 1 WHERE user_id = ?1 AND EXISTS (SELECT 1 FROM posts r WHERE r.parent_id = posts.id AND r.user_id IS NOT ?1)", args: mine },
    { sql: "DELETE FROM posts WHERE user_id = ?1", args: mine },
    { sql: "DELETE FROM follows WHERE follower_id = ?1 OR followee_id = ?1", args: mine },
    { sql: "DELETE FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE user_a = ?1 OR user_b = ?1)", args: mine },
    { sql: "DELETE FROM conversations WHERE user_a = ?1 OR user_b = ?1", args: mine },
  ];
}

/** Видаляє людину й усі її дані явно, не покладаючись на каскад зовнішніх ключів. */
export async function purgeUser(userId: string) {
  const u = await q1<{ email: string | null; phone: string | null }>("SELECT email, phone FROM users WHERE id = ?", [userId]);
  const c = await db();
  await c.batch(
    [
      ...communityPurge(userId),
      { sql: "DELETE FROM blocks WHERE blocker_id = ?1 OR blocked_id = ?1", args: [userId] },
      { sql: "UPDATE content_reports SET reporter_id = NULL WHERE reporter_id = ?", args: [userId] },
      { sql: "UPDATE content_reports SET author_id = NULL WHERE author_id = ?", args: [userId] },
      { sql: "DELETE FROM saved WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM applications WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM reminder_log WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM sessions WHERE user_id = ?", args: [userId] },
      { sql: "DELETE FROM otp_codes WHERE target IN (?, ?)", args: [u?.email ?? "", u?.phone ?? ""] },
      { sql: "DELETE FROM users WHERE id = ?", args: [userId] },
    ],
    "write",
  );
}
