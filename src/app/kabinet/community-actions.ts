"use server";

import { z } from "zod";
import { getSessionUser, type SessionUser } from "@/server/auth";
import { communityPurge, db, q1, run, audit } from "@/server/db";
import { canStartChat, findConversation, findMember, getFeed, saveMentions, visiblePost, type FeedFilter } from "@/server/community";
import { getOpportunity } from "@/lib/data";
import { GUARDIAN_AGE, ageOn } from "@/lib/age";
import {
  ADULT_AGE, CONTENT_REASONS, DM_POLICIES, MESSAGE_MAX, NAME_RE, POST_MAX, ROLES_MAX, contactsError, pickSkills, usernameError,
  type ActionResult, type ContentReason, type DmPolicy,
} from "@/lib/community";
import { todayKyiv } from "@/lib/status";

const HIDE_AFTER_REPORTS = 3;
const USERNAME_DAYS = 14;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const now = () => ago(0);
const HOUR = 3600_000;

async function member(): Promise<SessionUser & { username: string }> {
  const u = await getSessionUser();
  if (!u?.onboarded || !u.username) throw new Error("Потрібно приєднатися до спільноти");
  return { ...u, username: u.username };
}
const policySchema = z.enum(Object.keys(DM_POLICIES) as [DmPolicy, ...DmPolicy[]]);
const nameSchema = z.string().max(40);
const GONE = "Цю людину не знайдено";

/* ---------- Участь ---------- */

async function usernameProblem(u: SessionUser, username: string): Promise<string | null> {
  const bad = usernameError(username);
  if (bad) return bad;
  if (u.birthDate && username.includes(u.birthDate.slice(0, 4))) return "Тут твій рік народження, і вік побачать усі. Обери інші цифри";
  // колишній юзернейм лишається за власником, щоб ніхто не видав себе за нього
  if (await q1("SELECT 1 FROM users WHERE last_username = ? AND id != ?", [username, u.id])) return "Цей юзернейм уже зайнятий";
  return null;
}

async function setUsername(userId: string, username: string): Promise<ActionResult> {
  try {
    await run("UPDATE users SET last_username = COALESCE(username, last_username), username = ?, username_at = ? WHERE id = ?", [username, now(), userId]);
    return { ok: true };
  } catch (e) {
    if (/UNIQUE/i.test((e as Error).message)) return { ok: false, error: "Цей юзернейм уже зайнятий" };
    throw e;
  }
}

export async function joinAction(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const u = await getSessionUser();
  if (!u?.onboarded || !u.birthDate) return { ok: false, error: "Спершу заповни анкету" };
  if (u.username) return { ok: true };
  const username = String(fd.get("username") ?? "").trim().toLowerCase().replace(/^@/, "");
  const bad = (await usernameProblem(u, username))
    ?? (contactsError(u.bio) && "У біографії є контакти. Прибери їх у профілі: біографію побачать інші")
    ?? (NAME_RE.test(u.firstName) ? null : "Ім’я побачать інші. Залиш у ньому тільки букви — у налаштуваннях, «Про мене»");
  if (bad) return { ok: false, error: bad };
  // вийти й одразу повернутися під іншим іменем не можна: так тікали б від блокувань і скарг
  const before = await q1<{ last_username: string | null; username_at: string | null }>("SELECT last_username, username_at FROM users WHERE id = ?", [u.id]);
  if (before?.last_username && before.last_username !== username && (before.username_at ?? "") > ago(USERNAME_DAYS * 24 * HOUR)) {
    return { ok: false, error: `Перші ${USERNAME_DAYS} днів після виходу повернутися можна лише як ${before.last_username}` };
  }
  if (fd.get("rules") !== "on") return { ok: false, error: "Потрібна згода з правилами спільноти" };
  const age = ageOn(u.birthDate, todayKyiv(new Date()));
  if (age < GUARDIAN_AGE && fd.get("guardian") !== "on") return { ok: false, error: "Потрібне підтвердження, що батьки знають" };
  const r = await setUsername(u.id, username);
  if (!r.ok) return r;
  // неповнолітнім типово пишуть лише ті, на кого вони підписані самі
  await run("UPDATE users SET dm_policy = ?, activity_seen_at = ? WHERE id = ?", [age < ADULT_AGE ? "following" : "all", now(), u.id]);
  await audit(u.id, "community.join", u.id);
  return { ok: true };
}

export async function renameAction(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const u = await member();
  const username = String(fd.get("username") ?? "").trim().toLowerCase().replace(/^@/, "");
  if (username === u.username) return { ok: true };
  const bad = await usernameProblem(u, username);
  if (bad) return { ok: false, error: bad };
  const last = await q1<{ username_at: string }>("SELECT username_at FROM users WHERE id = ?", [u.id]);
  if (last && last.username_at > ago(USERNAME_DAYS * 24 * HOUR)) return { ok: false, error: `Змінювати юзернейм можна раз на ${USERNAME_DAYS} днів` };
  return setUsername(u.id, username);
}

export async function setDmPolicyAction(policy: string): Promise<ActionResult> {
  const u = await member();
  await run("UPDATE users SET dm_policy = ? WHERE id = ?", [policySchema.parse(policy), u.id]);
  return { ok: true };
}

export async function leaveAction(): Promise<ActionResult> {
  const u = await member();
  await (await db()).batch([...communityPurge(u.id), { sql: "UPDATE users SET last_username = username, username = NULL, username_at = ? WHERE id = ?", args: [now(), u.id] }], "write");
  await audit(u.id, "community.leave", u.id);
  return { ok: true };
}

/* ---------- Дописи ---------- */

export async function postAction(input: { text: string; parentId?: number; slug?: string; team?: boolean; roles?: string[] }): Promise<ActionResult & { id?: number }> {
  const u = await member();
  const p = z.object({
    text: z.string().trim().min(1).max(POST_MAX), parentId: z.number().int().positive().optional(), slug: z.string().max(100).optional(),
    team: z.boolean().optional(), roles: z.array(z.string()).max(50).optional(),
  }).safeParse(input);
  if (!p.success) return { ok: false, error: `Напиши від 1 до ${POST_MAX} символів` };
  const { text, parentId, slug } = p.data;
  const team = Boolean(p.data.team && !parentId);
  const bad = contactsError(text);
  if (bad) return { ok: false, error: bad };
  if (parentId && !(await visiblePost(u.id, parentId))) return { ok: false, error: "Цього допису вже немає" };
  if (slug && !(await getOpportunity(slug))) return { ok: false, error: "Цієї можливості вже немає" };
  const res = await run(
    `INSERT INTO posts (user_id, parent_id, text, slug, created_at, team, roles) SELECT ?1, ?2, ?3, ?4, ?5, ?7, ?8
      WHERE (SELECT COUNT(*) FROM posts WHERE user_id = ?1 AND created_at > ?6) < 30`,
    [u.id, parentId ?? null, text, parentId ? null : slug ?? null, now(), ago(HOUR), team ? 1 : 0, JSON.stringify(team ? pickSkills(p.data.roles).slice(0, ROLES_MAX) : [])],
  );
  if (res.rowsAffected === 0) return { ok: false, error: "Забагато дописів за годину. Зроби паузу." };
  const id = Number(res.lastInsertRowid);
  await saveMentions(u.id, id, text);
  return { ok: true, id };
}

/** Автор закриває пошук команди (або відкриває знову). */
export async function teamFoundAction(id: number, found: boolean): Promise<ActionResult> {
  const u = await member();
  const r = await run("UPDATE posts SET found = ? WHERE id = ? AND user_id = ? AND team = 1 AND deleted = 0", [found ? 1 : 0, id, u.id]);
  return r.rowsAffected ? { ok: true } : { ok: false, error: "Допис не знайдено" };
}

export async function deletePostAction(id: number): Promise<ActionResult> {
  const u = await member();
  // є відповіді — лишаємо порожню позначку, щоб гілка не розсипалась
  const own = await q1("SELECT 1 FROM posts WHERE id = ? AND user_id = ? AND deleted = 0", [id, u.id]);
  if (!own) return { ok: false, error: "Допис не знайдено" };
  await (await db()).batch(
    [
      { sql: "DELETE FROM post_likes WHERE post_id = ?", args: [id] },
      { sql: "DELETE FROM mentions WHERE post_id = ?", args: [id] },
      { sql: "UPDATE posts SET text = '', slug = NULL, deleted = 1, user_id = NULL WHERE id = ?1 AND EXISTS (SELECT 1 FROM posts r WHERE r.parent_id = ?1)", args: [id] },
      { sql: "DELETE FROM posts WHERE id = ? AND deleted = 0", args: [id] },
    ],
    "write",
  );
  return { ok: true };
}

export async function likeAction(id: number, on: boolean): Promise<ActionResult> {
  const u = await member();
  if (!on) await run("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?", [id, u.id]);
  else if (await visiblePost(u.id, id)) await run("INSERT OR IGNORE INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)", [id, u.id, now()]);
  else return { ok: false, error: "Цього допису вже немає" };
  return { ok: true };
}

const filterSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("all") }), z.object({ kind: z.literal("following") }), z.object({ kind: z.literal("team"), fit: z.boolean().optional() }),
  z.object({ kind: z.literal("opp"), slug: z.string().max(100) }), z.object({ kind: z.literal("user"), username: nameSchema }),
]);
export async function moreAction(filter: FeedFilter, before: number) {
  const u = await member();
  return getFeed(u.id, filterSchema.parse(filter), z.number().int().positive().parse(before));
}

export async function seenActivityAction() {
  const u = await member();
  await run("UPDATE users SET activity_seen_at = ? WHERE id = ?", [now(), u.id]);
}

/* ---------- Люди ---------- */

export async function followAction(username: string, on: boolean): Promise<ActionResult> {
  const u = await member();
  const m = await findMember(u.id, nameSchema.parse(username));
  if (!m || m.id === u.id || m.i_blocked) return { ok: false, error: GONE };
  if (on) await run("INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)", [u.id, m.id, now()]);
  else await run("DELETE FROM follows WHERE follower_id = ? AND followee_id = ?", [u.id, m.id]);
  return { ok: true };
}

export async function blockAction(username: string, on: boolean): Promise<ActionResult> {
  const u = await member();
  // шукаємо напряму: заблокувати можна й того, хто вже заблокував тебе
  const m = await q1<{ id: string }>("SELECT id FROM users WHERE username = ?", [nameSchema.parse(username)]);
  if (!m || m.id === u.id) return { ok: false, error: GONE };
  if (!on) {
    await run("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?", [u.id, m.id]);
    return { ok: true };
  }
  await (await db()).batch(
    [
      { sql: "INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)", args: [u.id, m.id, now()] },
      { sql: "DELETE FROM follows WHERE (follower_id = ?1 AND followee_id = ?2) OR (follower_id = ?2 AND followee_id = ?1)", args: [u.id, m.id] },
    ],
    "write",
  );
  return { ok: true };
}

/* ---------- Повідомлення ---------- */

/** postId — допис про пошук команди, на який людина відгукується. */
export async function sendMessageAction(username: string, raw: string, postId?: number): Promise<ActionResult> {
  const u = await member();
  const text = z.string().trim().min(1).max(MESSAGE_MAX).safeParse(raw);
  if (!text.success) return { ok: false, error: `Напиши від 1 до ${MESSAGE_MAX} символів` };
  const closed = { ok: false, error: "Цій людині зараз не можна написати" };
  const m = await findMember(u.id, nameSchema.parse(username));
  if (!m || m.i_blocked) return closed;

  let c = await findConversation(u.id, m.id);
  if (!c) {
    if (!(await canStartChat(u, m))) return closed;
    const [a, b] = u.id < m.id ? [u.id, m.id] : [m.id, u.id];
    const made = await run(
      `INSERT OR IGNORE INTO conversations (user_a, user_b, started_by, created_at) SELECT ?1, ?2, ?3, ?4
        WHERE (SELECT COUNT(*) FROM conversations WHERE started_by = ?3 AND created_at > ?5) < 10`,
      [a, b, u.id, now(), ago(24 * HOUR)],
    );
    c = await findConversation(u.id, m.id);
    if (!c) return { ok: false, error: made.rowsAffected === 0 ? "Забагато нових розмов за день. Спробуй завтра." : closed.error };
  }
  const post = postId === undefined ? undefined : await visiblePost(u.id, postId);
  // поки запит не прийнято, автор може надіслати лише одне повідомлення
  const res = await run(
    `INSERT INTO messages (conversation_id, user_id, text, created_at, post_id) SELECT ?1, ?2, ?3, ?4, ?6
      WHERE (SELECT COUNT(*) FROM messages WHERE user_id = ?2 AND created_at > ?5) < 200
        AND (SELECT state = 'open' OR started_by != ?2 OR NOT EXISTS (SELECT 1 FROM messages WHERE conversation_id = ?1 AND user_id = ?2) FROM conversations WHERE id = ?1)`,
    [c.id, u.id, text.data, now(), ago(HOUR), post?.team && post.user_id === m.id ? postId! : null],
  );
  if (res.rowsAffected === 0) return { ok: false, error: c.state !== "open" && c.started_by === u.id ? "Зачекай, поки людина прийме запит" : "Забагато повідомлень. Зроби паузу." };
  if (c.started_by !== u.id && c.state !== "open") await run("UPDATE conversations SET state = 'open' WHERE id = ?", [c.id]);
  return { ok: true };
}

export async function answerRequestAction(username: string, accept: boolean): Promise<ActionResult> {
  const u = await member();
  const m = await findMember(u.id, nameSchema.parse(username));
  const c = m && (await findConversation(u.id, m.id));
  if (!c || c.started_by === u.id || c.state !== "request") return { ok: false, error: "Запиту вже немає" };
  await run("UPDATE conversations SET state = ? WHERE id = ?", [accept ? "open" : "declined", c.id]);
  return { ok: true };
}

/* ---------- Скарги ---------- */

export async function reportContentAction(kind: string, target: string, reason: string): Promise<ActionResult> {
  const u = await member();
  const k = z.enum(["post", "message", "user"]).parse(kind);
  const r = z.enum(Object.keys(CONTENT_REASONS) as [ContentReason, ...ContentReason[]]).parse(reason);
  let found: { target: string; author: string; text: string } | undefined;
  if (k === "post") {
    const p = await visiblePost(u.id, Number(target));
    if (p?.user_id) found = { target: String(p.pid), author: p.user_id, text: p.text };
  } else if (k === "message") {
    const m = await q1<{ id: number; user_id: string; text: string }>(
      "SELECT m.id, m.user_id, m.text FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE m.id = ?1 AND (c.user_a = ?2 OR c.user_b = ?2)",
      [Number(target), u.id],
    );
    if (m) found = { target: String(m.id), author: m.user_id, text: m.text };
  } else {
    const m = await findMember(u.id, nameSchema.parse(target), { chat: true });
    if (m) found = { target: m.id, author: m.id, text: `@${m.username} · ${m.first_name}\n${m.bio}` };
  }
  if (!found || found.author === u.id) return { ok: false, error: "Не знайдено" };
  const limited = await q1<{ n: number }>("SELECT COUNT(*) AS n FROM content_reports WHERE reporter_id = ? AND created_at > ?", [u.id, ago(24 * HOUR)]);
  if (Number(limited?.n) >= 30) return { ok: false, error: "Забагато скарг за день" };
  await run("INSERT OR IGNORE INTO content_reports (kind, target_id, author_id, reporter_id, reason, snapshot, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    k, found.target, found.author, u.id, r, found.text, now(),
  ]);
  await run("DELETE FROM content_reports WHERE handled_at < ?", [ago(365 * 24 * HOUR)]);
  if (k === "post") {
    await run(
      "UPDATE posts SET hidden = 1 WHERE id = ?1 AND (SELECT COUNT(*) FROM content_reports WHERE kind = 'post' AND target_id = ?2 AND handled_at IS NULL) >= ?3",
      [Number(found.target), found.target, HIDE_AFTER_REPORTS],
    );
  }
  return { ok: true };
}
