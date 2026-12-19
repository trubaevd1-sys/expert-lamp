/**
 * Вхід без пароля: одноразовий 6-значний код на пошту або телефон.
 * Коди зберігаються тільки як HMAC-хеш, діють 10 хвилин, максимум 5 спроб.
 * Сесія — випадковий токен у httpOnly-cookie; у базі лежить тільки його SHA-256.
 */
import "server-only";
import crypto from "node:crypto";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { q, q1, run, audit } from "./db";
import { pickSkills, type DmPolicy, type Skill } from "@/lib/community";

export type Channel = "email" | "phone";

export const SESSION_COOKIE = "wm_session";
const SESSION_DAYS = 30;
const CODE_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;
const MAX_PER_TARGET_HOUR = 5;
const MAX_PER_IP_HOUR = 20;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET не задано (мінімум 32 символи). Додай його в змінні середовища.");
  }
  return "dev-only-secret-change-me-in-production-0000";
}

const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
/** Підпис для внутрішніх посилань і хешів. Префікс у рядку розділяє призначення. */
export const hmac = (s: string) => crypto.createHmac("sha256", secret()).update(s).digest("hex");

/** Нормалізує пошту або український номер. Повертає null, якщо формат хибний. */
export function normalizeTarget(channel: Channel, raw: string): string | null {
  const v = raw.trim();
  if (channel === "email") {
    const e = v.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200 ? e : null;
  }
  const digits = v.replace(/[^\d]/g, "");
  let n = digits;
  if (/^0\d{9}$/.test(n)) n = "38" + n;
  if (/^80\d{9}$/.test(n)) n = "3" + n;
  return /^380\d{9}$/.test(n) ? "+" + n : null;
}

export async function clientIpHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return hmac("ip:" + ip).slice(0, 32);
}

type IssueResult = { ok: true; code: string } | { ok: false; error: string; retryIn?: number };

export async function issueCode(channel: Channel, target: string): Promise<IssueResult> {
  const now = Date.now();
  const hourAgo = new Date(now - 3600_000).toISOString();
  const ipHash = await clientIpHash();

  const last = await q1<{ created_at: string }>(
    "SELECT created_at FROM otp_codes WHERE target = ? ORDER BY id DESC LIMIT 1",
    [target],
  );
  if (last) {
    const wait = RESEND_SECONDS - Math.floor((now - Date.parse(last.created_at)) / 1000);
    if (wait > 0) return { ok: false, error: `Новий код можна отримати через ${wait} с.`, retryIn: wait };
  }
  const perTarget = await q1<{ n: number }>("SELECT COUNT(*) AS n FROM otp_codes WHERE target = ? AND created_at > ?", [target, hourAgo]);
  const perIp = await q1<{ n: number }>("SELECT COUNT(*) AS n FROM otp_codes WHERE ip_hash = ? AND created_at > ?", [ipHash, hourAgo]);
  if (Number(perTarget?.n) >= MAX_PER_TARGET_HOUR || Number(perIp?.n) >= MAX_PER_IP_HOUR) {
    return { ok: false, error: "Забагато спроб. Спробуй через годину." };
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  await run("UPDATE otp_codes SET used_at = ? WHERE target = ? AND used_at IS NULL", [new Date(now).toISOString(), target]);
  await run(
    "INSERT INTO otp_codes (channel, target, code_hash, ip_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)",
    [channel, target, hmac(`${target}:${code}`), ipHash, new Date(now).toISOString(), new Date(now + CODE_TTL_MIN * 60_000).toISOString()],
  );
  // прибирання старих кодів
  await run("DELETE FROM otp_codes WHERE created_at < ?", [new Date(now - 7 * 86400_000).toISOString()]);
  return { ok: true, code };
}

type VerifyResult = { ok: true; userId: string; isNew: boolean } | { ok: false; error: string };

export async function verifyCode(channel: Channel, target: string, code: string): Promise<VerifyResult> {
  const row = await q1<{ id: number; code_hash: string; attempts: number; expires_at: string }>(
    "SELECT id, code_hash, attempts, expires_at FROM otp_codes WHERE target = ? AND channel = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1",
    [target, channel],
  );
  if (!row || Date.parse(row.expires_at) < Date.now()) return { ok: false, error: "Код застарів. Отримай новий." };
  // спробу списуємо ДО порівняння й атомарно — паралельні запити не обійдуть ліміт
  const spent = await run("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ? AND attempts < ? AND used_at IS NULL", [row.id, MAX_ATTEMPTS]);
  if (spent.rowsAffected === 0) return { ok: false, error: "Забагато невдалих спроб. Отримай новий код." };

  const expected = Buffer.from(row.code_hash, "hex");
  const actual = Buffer.from(hmac(`${target}:${code.trim()}`), "hex");
  if (!crypto.timingSafeEqual(expected, actual)) {
    const left = MAX_ATTEMPTS - row.attempts - 1;
    return { ok: false, error: left > 0 ? `Невірний код. Залишилось спроб: ${left}.` : "Невірний код. Отримай новий." };
  }
  const used = await run("UPDATE otp_codes SET used_at = ? WHERE id = ? AND used_at IS NULL", [new Date().toISOString(), row.id]);
  if (used.rowsAffected === 0) return { ok: false, error: "Код уже використано. Отримай новий." };

  const col = channel === "email" ? "email" : "phone";
  const existing = await q1<{ id: string; status: string }>(`SELECT id, status FROM users WHERE ${col} = ?`, [target]);
  if (existing?.status === "blocked") return { ok: false, error: "Акаунт заблоковано. Напиши нам, якщо це помилка." };

  const now = new Date().toISOString();
  if (existing) {
    await run("UPDATE users SET last_login_at = ? WHERE id = ?", [now, existing.id]);
    await maybePromoteAdmin(existing.id, channel, target);
    return { ok: true, userId: existing.id, isNew: false };
  }
  const id = crypto.randomUUID();
  await run(`INSERT INTO users (id, ${col}, created_at, last_login_at) VALUES (?, ?, ?, ?)`, [id, target, now, now]);
  await maybePromoteAdmin(id, channel, target);
  await audit(id, "user.register", id, { channel });
  return { ok: true, userId: id, isNew: true };
}

async function maybePromoteAdmin(userId: string, channel: Channel, target: string) {
  if (channel !== "email") return;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (list.includes(target)) {
    await run("UPDATE users SET role = 'admin' WHERE id = ? AND role != 'admin'", [userId]);
  }
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const h = await headers();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await run("INSERT INTO sessions (id, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)", [
    sha256(token),
    userId,
    new Date().toISOString(),
    expires.toISOString(),
    (h.get("user-agent") ?? "").slice(0, 200),
  ]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && !(process.env.SITE_INSECURE_COOKIES === "1"),
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE id = ?", [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: string;
  email: string | null;
  phone: string | null;
  firstName: string;
  lastName: string;
  birthDate: string | null;
  gender: string | null;
  bio: string;
  region: string | null;
  interests: string[];
  skills: Skill[];
  hasAvatar: boolean;
  avatarVersion: number;
  role: "user" | "admin";
  onboarded: boolean;
  reminders: boolean;
  cover: string;
  /** null — людина не приєдналася до спільноти. */
  username: string | null;
  dmPolicy: DmPolicy;
  createdAt: string;
};

type UserRow = {
  id: string; email: string | null; phone: string | null; first_name: string; last_name: string;
  birth_date: string | null; gender: string | null; bio: string; region: string | null; interests: string; skills: string;
  has_avatar: number; avatar_version: number; role: string; onboarded: number; reminders: number; username: string | null; dm_policy: string; cover: string; created_at: string; status: string;
};

/** Поточний користувач або null. Читає cookie — викликати тільки за Suspense, у діях чи route handlers. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await io(); // далі читаємо поточний час — не під час передзавантаження
  const u = await q1<UserRow>(
    `SELECT u.id, u.email, u.phone, u.first_name, u.last_name, u.birth_date, u.gender, u.bio, u.region, u.interests, u.skills,
            u.avatar IS NOT NULL AS has_avatar, u.avatar_version, u.role, u.onboarded, u.reminders, u.username, u.dm_policy, u.cover, u.created_at, u.status
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > ?`,
    [sha256(token), new Date().toISOString()],
  );
  if (!u || u.status === "blocked") return null;
  let interests: string[] = [];
  try { interests = JSON.parse(u.interests); } catch {}
  return {
    id: u.id, email: u.email, phone: u.phone, firstName: u.first_name, lastName: u.last_name,
    birthDate: u.birth_date, gender: u.gender, bio: u.bio, region: u.region, interests, skills: pickSkills(JSON.parse(u.skills)),
    hasAvatar: Boolean(u.has_avatar), avatarVersion: Number(u.avatar_version),
    role: u.role === "admin" ? "admin" : "user", onboarded: Boolean(u.onboarded), reminders: Boolean(u.reminders), username: u.username, dmPolicy: u.dm_policy as DmPolicy, cover: u.cover, createdAt: u.created_at,
  };
}

export async function requireAdmin(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u || u.role !== "admin") throw new Error("Немає доступу");
  return u;
}

export async function deleteUserSessions(userId: string) {
  await run("DELETE FROM sessions WHERE user_id = ?", [userId]);
}

export async function listUserSessions(userId: string) {
  return q<{ created_at: string; user_agent: string }>(
    "SELECT created_at, user_agent FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC",
    [userId, new Date().toISOString()],
  );
}
