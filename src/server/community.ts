/**
 * Спільнота: дописи, підписки, активність, особисті повідомлення.
 * Усі запити мають бачити світ очима viewer: заблоковані (в обидва боки) одне одного не бачать.
 */
import "server-only";
import type { InValue } from "@libsql/client";
import type { SessionUser } from "./auth";
import { q, q1, run } from "./db";
import { getOpportunities } from "@/lib/data";
import { ageOn } from "@/lib/age";
import { ADULT_AGE, type ChatState, type DmPolicy, type Message, type Person, type Post } from "@/lib/community";
import { todayKyiv } from "@/lib/status";

const PAGE = 20;

type PersonRow = { id: string; username: string; first_name: string; has_avatar: number; avatar_version: number };
const PERSON = "u.id, u.username, u.first_name, u.avatar IS NOT NULL AS has_avatar, u.avatar_version";
export const toPerson = (r: PersonRow): Person => ({
  username: r.username, name: r.first_name, initials: (r.first_name[0] ?? r.username[0]).toUpperCase(),
  avatar: r.has_avatar ? `/api/avatar/${r.id}?v=${r.avatar_version}` : null,
});

/** Між ?1 (глядач) і колонкою немає блокування в жоден бік. */
const noBlock = (col: string) =>
  `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ?1 AND b.blocked_id = ${col}) OR (b.blocker_id = ${col} AND b.blocked_id = ?1))`;

export async function blockedBetween(a: string, b: string) {
  return Boolean(await q1("SELECT 1 FROM blocks WHERE (blocker_id = ?1 AND blocked_id = ?2) OR (blocker_id = ?2 AND blocked_id = ?1)", [a, b]));
}

export async function canSeeProfile(viewer: SessionUser, id: string) {
  if (!viewer.username) return false;
  return Boolean(await q1(`SELECT 1 FROM users u WHERE u.id = ?2 AND u.username IS NOT NULL AND u.status = 'active' AND ${noBlock("u.id")}`, [viewer.id, id]));
}

/* ---------- Люди ---------- */

type Member = PersonRow & { bio: string; interests: string; birth_date: string; dm_policy: DmPolicy; cover: string };

/** Учасник за юзернеймом. Хто заблокував глядача, для нього не існує; кого заблокував глядач — видно, щоб розблокувати. */
export async function findMember(viewerId: string, username: string) {
  return q1<Member & { i_blocked: number; following: number; follows_me: number; followers: number; posts: number }>(
    `SELECT ${PERSON}, u.bio, u.interests, u.birth_date, u.dm_policy, u.cover,
            EXISTS (SELECT 1 FROM blocks WHERE blocker_id = ?1 AND blocked_id = u.id) AS i_blocked,
            EXISTS (SELECT 1 FROM follows WHERE follower_id = ?1 AND followee_id = u.id) AS following,
            EXISTS (SELECT 1 FROM follows WHERE follower_id = u.id AND followee_id = ?1) AS follows_me,
            (SELECT COUNT(*) FROM follows WHERE followee_id = u.id) AS followers,
            (SELECT COUNT(*) FROM posts WHERE user_id = u.id AND parent_id IS NULL AND deleted = 0 AND hidden = 0) AS posts
       FROM users u WHERE u.username = ?2 AND u.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM blocks WHERE blocker_id = u.id AND blocked_id = ?1)`,
    [viewerId, username.toLowerCase()],
  );
}

export async function searchPeople(viewerId: string, text: string): Promise<Person[]> {
  const s = text.trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9_]{2,20}$/.test(s)) return [];
  const rows = await q<PersonRow>(
    `SELECT ${PERSON} FROM users u WHERE substr(u.username, 1, length(?2)) = ?2 AND u.status = 'active' AND u.id != ?1 AND ${noBlock("u.id")} ORDER BY u.username LIMIT 20`,
    [viewerId, s],
  );
  return rows.map(toPerson);
}

export async function listBlocked(userId: string): Promise<Person[]> {
  return (await q<PersonRow>(`SELECT ${PERSON} FROM blocks b JOIN users u ON u.id = b.blocked_id WHERE b.blocker_id = ? AND u.username IS NOT NULL ORDER BY b.created_at DESC`, [userId])).map(toPerson);
}

/* ---------- Дописи ---------- */

type PostRow = PersonRow & {
  pid: number; text: string; slug: string | null; parent_id: number | null; created_at: string; hidden: number; deleted: number; team: number;
  user_id: string | null; likes: number; replies: number; liked: number; visible: number;
};
const VISIBLE = `(p.deleted = 0 AND u.status = 'active' AND (p.hidden = 0 OR p.user_id = ?1) AND ${noBlock("p.user_id")})`;
const POSTS = `SELECT p.id AS pid, p.text, p.slug, p.parent_id, p.created_at, p.hidden, p.deleted, p.team, p.user_id, ${PERSON},
    (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS likes,
    (SELECT COUNT(*) FROM posts r WHERE r.parent_id = p.id AND r.hidden = 0 AND r.deleted = 0) AS replies,
    EXISTS (SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = ?1) AS liked,
    ${VISIBLE} AS visible
  FROM posts p LEFT JOIN users u ON u.id = p.user_id`;

async function toPosts(rows: PostRow[], viewerId: string): Promise<Post[]> {
  const titles = rows.some((r) => r.slug) ? new Map((await getOpportunities()).map((o) => [o.slug, o.title])) : new Map<string, string>();
  return rows.map((r) => {
    const id = Number(r.pid);
    // недоступний допис у гілці показуємо позначкою, без тексту й автора
    if (!r.visible) return { id, text: "", createdAt: r.created_at, parentId: r.parent_id, deleted: true, hidden: false, author: null, mine: false, team: false, likes: 0, replies: 0, liked: false, opp: null };
    return {
      id, text: r.text, createdAt: r.created_at, parentId: r.parent_id, deleted: false, hidden: Boolean(r.hidden), author: toPerson(r), mine: r.user_id === viewerId, team: Boolean(r.team),
      likes: Number(r.likes), replies: Number(r.replies), liked: Boolean(r.liked),
      opp: r.slug && titles.has(r.slug) ? { slug: r.slug, title: titles.get(r.slug)! } : null,
    };
  });
}

export type FeedFilter = { kind: "all" } | { kind: "following" } | { kind: "team" } | { kind: "opp"; slug: string } | { kind: "user"; username: string };

export async function getFeed(viewerId: string, f: FeedFilter, before?: number): Promise<{ posts: Post[]; next: number | null }> {
  const args: InValue[] = [viewerId, before ?? Number.MAX_SAFE_INTEGER];
  let where = "p.parent_id IS NULL";
  if (f.kind === "following") where += " AND (p.user_id = ?1 OR p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?1))";
  if (f.kind === "team") where += " AND p.team = 1";
  if (f.kind === "opp") { where += " AND p.slug = ?3"; args.push(f.slug); }
  if (f.kind === "user") { where += " AND u.username = ?3"; args.push(f.username); }
  const rows = await q<PostRow>(`${POSTS} WHERE ${where} AND p.id < ?2 AND ${VISIBLE} ORDER BY p.id DESC LIMIT ${PAGE + 1}`, args);
  const page = rows.slice(0, PAGE);
  return { posts: await toPosts(page, viewerId), next: rows.length > PAGE ? Number(page[PAGE - 1].pid) : null };
}

/** Допис, ланцюжок того, на що він відповідає, і відповіді. */
export async function getThread(viewerId: string, id: number) {
  const get = (x: number) => q1<PostRow>(`${POSTS} WHERE p.id = ?2`, [viewerId, x]);
  const row = await get(id);
  if (!row || !row.visible) return null;
  const chain: PostRow[] = [];
  for (let p = row.parent_id; p !== null && chain.length < 10; ) {
    const up = await get(p);
    if (!up) break;
    chain.unshift(up);
    p = up.parent_id;
  }
  const replies = await q<PostRow>(`${POSTS} WHERE p.parent_id = ?2 AND ${VISIBLE} ORDER BY p.id LIMIT 200`, [viewerId, id]);
  const all = await toPosts([...chain, row, ...replies], viewerId);
  return { parents: all.slice(0, chain.length), post: all[chain.length], replies: all.slice(chain.length + 1) };
}

export async function visiblePost(viewerId: string, id: number) {
  if (!Number.isSafeInteger(id)) return undefined;
  const r = await q1<PostRow>(`${POSTS} WHERE p.id = ?2`, [viewerId, id]);
  return r?.visible ? r : undefined;
}

/* ---------- Активність ---------- */

const ACTIVITY = `
  SELECT 'like' AS kind, l.user_id AS actor, l.post_id AS post_id, l.created_at AS at FROM post_likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id != ?1
  UNION ALL SELECT 'reply', r.user_id, r.id, r.created_at FROM posts r JOIN posts p ON p.id = r.parent_id WHERE p.user_id = ?1 AND r.user_id != ?1 AND r.hidden = 0 AND r.deleted = 0
  UNION ALL SELECT 'follow', f.follower_id, NULL, f.created_at FROM follows f WHERE f.followee_id = ?1`;

export type Activity = { kind: "like" | "reply" | "follow"; person: Person; postId: number | null; text: string; at: string; fresh: boolean };

export async function getActivity(userId: string): Promise<Activity[]> {
  const rows = await q<PersonRow & { kind: Activity["kind"]; post_id: number | null; at: string; text: string | null; fresh: number }>(
    `SELECT a.kind, a.post_id, a.at, p.text, a.at > COALESCE((SELECT activity_seen_at FROM users WHERE id = ?1), '') AS fresh, ${PERSON}
       FROM (${ACTIVITY}) a JOIN users u ON u.id = a.actor LEFT JOIN posts p ON p.id = a.post_id
      WHERE u.status = 'active' AND u.username IS NOT NULL AND ${noBlock("a.actor")} ORDER BY a.at DESC LIMIT 50`,
    [userId],
  );
  return rows.map((r) => ({ kind: r.kind, person: toPerson(r), postId: r.post_id, text: r.text ?? "", at: r.at, fresh: Boolean(r.fresh) }));
}

export async function getUnread(userId: string) {
  const [a, m] = await Promise.all([
    q1<{ n: number }>(
      `SELECT COUNT(*) AS n FROM (${ACTIVITY}) a JOIN users u ON u.id = a.actor
        WHERE u.status = 'active' AND a.at > COALESCE((SELECT activity_seen_at FROM users WHERE id = ?1), '') AND ${noBlock("a.actor")}`,
      [userId],
    ),
    q1<{ n: number }>(
      `SELECT COUNT(DISTINCT c.id) AS n FROM conversations c JOIN messages m ON m.conversation_id = c.id
         JOIN users u ON u.id = m.user_id
        WHERE (c.user_a = ?1 OR c.user_b = ?1) AND m.user_id != ?1 AND u.status = 'active'
          AND m.id > CASE WHEN c.user_a = ?1 THEN c.seen_a ELSE c.seen_b END
          AND NOT (c.state = 'declined' AND c.started_by != ?1) AND ${noBlock("m.user_id")}`,
      [userId],
    ),
  ]);
  return { activity: Number(a?.n ?? 0), messages: Number(m?.n ?? 0) };
}

/* ---------- Повідомлення ---------- */

export type Conversation = { id: number; user_a: string; user_b: string; started_by: string; state: "request" | "open" | "declined" };
const pair = (a: string, b: string) => (a < b ? [a, b] : [b, a]);

export function findConversation(a: string, b: string) {
  return q1<Conversation>("SELECT id, user_a, user_b, started_by, state FROM conversations WHERE user_a = ? AND user_b = ?", pair(a, b));
}

const isAdult = (birth: string) => ageOn(birth, todayKyiv(new Date())) >= ADULT_AGE;

/**
 * Чи може людина почати розмову. Дорослі й неповнолітні не можуть писати одне одному першими — у жоден бік.
 * Причину не уточнюємо: інакше відмова розкривала б вік або блокування.
 */
export async function canStartChat(from: SessionUser, to: Member): Promise<boolean> {
  if (!from.username || !from.birthDate || from.id === to.id) return false;
  if (isAdult(from.birthDate) !== isAdult(to.birth_date)) return false;
  if (await blockedBetween(from.id, to.id)) return false;
  if (to.dm_policy === "none") return false;
  if (to.dm_policy === "all") return true;
  return Boolean(await q1("SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?", [to.id, from.id]));
}

/** Стан розмови очима того, хто дивиться. Про відхилення автор запиту не дізнається. */
export async function chatState(me: SessionUser, other: Member, c: Conversation | undefined): Promise<ChatState> {
  if (await blockedBetween(me.id, other.id)) return "closed";
  if (!c) return (await canStartChat(me, other)) ? "none" : "closed";
  if (c.state === "open") return "open";
  if (c.started_by === me.id) return "request";
  return c.state === "request" ? "incoming" : "open"; // відхилив(-ла), але може написати й відкрити розмову
}

export async function getMessages(c: Conversation, meId: string, after = 0): Promise<Message[]> {
  const rows = await q<{ id: number; user_id: string; text: string; created_at: string }>(
    "SELECT * FROM (SELECT id, user_id, text, created_at FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id DESC LIMIT 200) ORDER BY id",
    [c.id, after],
  );
  return rows.map((r) => ({ id: Number(r.id), mine: r.user_id === meId, text: r.text, createdAt: r.created_at }));
}

export async function markSeen(c: Conversation, meId: string, lastId: number) {
  const col = c.user_a === meId ? "seen_a" : "seen_b";
  await run(`UPDATE conversations SET ${col} = ? WHERE id = ? AND ${col} < ?`, [lastId, c.id, lastId]);
}

export type Dialog = { person: Person; last: string; lastMine: boolean; at: string; unread: boolean; request: boolean };

export async function listDialogs(meId: string): Promise<Dialog[]> {
  const rows = await q<PersonRow & { text: string; at: string; sender: string; mid: number; seen: number; state: string; started_by: string }>(
    `SELECT ${PERSON}, m.text, m.created_at AS at, m.user_id AS sender, m.id AS mid, c.state, c.started_by,
            CASE WHEN c.user_a = ?1 THEN c.seen_a ELSE c.seen_b END AS seen
       FROM conversations c
       JOIN users u ON u.id = CASE WHEN c.user_a = ?1 THEN c.user_b ELSE c.user_a END
       JOIN messages m ON m.id = (SELECT MAX(id) FROM messages WHERE conversation_id = c.id)
      WHERE (c.user_a = ?1 OR c.user_b = ?1) AND u.status = 'active' AND u.username IS NOT NULL
        AND NOT (c.state = 'declined' AND c.started_by != ?1) AND ${noBlock("u.id")}
      ORDER BY m.id DESC LIMIT 100`,
    [meId],
  );
  return rows.map((r) => ({
    person: toPerson(r), last: r.text, lastMine: r.sender === meId, at: r.at,
    unread: r.sender !== meId && Number(r.mid) > Number(r.seen), request: r.state === "request" && r.started_by !== meId,
  }));
}
