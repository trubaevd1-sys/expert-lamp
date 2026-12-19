/**
 * Спільнота: дописи, підписки, активність, особисті повідомлення.
 * Усі запити мають бачити світ очима viewer: заблоковані (в обидва боки) одне одного не бачать.
 */
import "server-only";
import type { InValue } from "@libsql/client";
import type { SessionUser } from "./auth";
import { q, q1, run } from "./db";
import { getOpportunities } from "@/lib/data";
import { ADULT_AGE, MENTION_RE, pickSkills, type ChatState, type DmPolicy, type Message, type Person, type Post } from "@/lib/community";
import { todayKyiv } from "@/lib/status";

const PAGE = 20;

type PersonRow = { id: string; username: string; first_name: string; has_avatar: number; avatar_version: number; blocked_me?: number };
const PERSON = "u.id, u.username, u.first_name, u.avatar IS NOT NULL AS has_avatar, u.avatar_version";
export const toPerson = (r: PersonRow): Person => ({
  username: r.username, name: r.first_name, initials: (r.first_name[0] ?? r.username[0]).toUpperCase(),
  avatar: r.has_avatar && !r.blocked_me ? `/api/avatar/${r.id}?v=${r.avatar_version}` : null,
});

/** Між двома людьми немає блокування в жоден бік. */
const unblocked = (a: string, b: string) =>
  `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${a} AND b.blocked_id = ${b}) OR (b.blocker_id = ${b} AND b.blocked_id = ${a}))`;
/** Те саме між ?1 (глядач) і колонкою. */
const noBlock = (col: string) => unblocked("?1", col);

/** Людина u і ?1 — обоє дорослі або обоє неповнолітні. */
const sameAge = () => {
  const t = todayKyiv(new Date());
  const adult = (birth: string) => `(${birth} <= '${Number(t.slice(0, 4)) - ADULT_AGE}${t.slice(4)}')`;
  return `${adult("u.birth_date")} = ${adult("(SELECT birth_date FROM users WHERE id = ?1)")}`;
};
const FOLLOWS_ME = "EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = u.id AND f.followee_id = ?1)";
/**
 * Чи може ?1 першим написати людині u. Дорослі й неповнолітні не можуть писати одне одному першими — у жоден бік.
 * Причину назовні не уточнюємо: інакше відмова розкривала б вік або блокування.
 */
const mayWrite = () => `(u.id != ?1 AND u.username IS NOT NULL AND u.status = 'active' AND u.dm_policy != 'none' AND ${noBlock("u.id")}
    AND (u.dm_policy = 'all' OR ${FOLLOWS_ME}) AND ${sameAge()})`;
const TALK = "EXISTS (SELECT 1 FROM conversations c WHERE (c.user_a = ?1 AND c.user_b = u.id) OR (c.user_a = u.id AND c.user_b = ?1))";

export async function blockedBetween(a: string, b: string) {
  return Boolean(await q1("SELECT 1 FROM blocks WHERE (blocker_id = ?1 AND blocked_id = ?2) OR (blocker_id = ?2 AND blocked_id = ?1)", [a, b]));
}

export async function canSeeProfile(viewer: SessionUser, id: string) {
  if (!viewer.username) return false;
  return Boolean(await q1(`SELECT 1 FROM users u WHERE u.id = ?2 AND u.username IS NOT NULL AND u.status = 'active' AND ${noBlock("u.id")}`, [viewer.id, id]));
}

/* ---------- Люди ---------- */

type Member = PersonRow & { bio: string; interests: string; skills: string; dm_policy: DmPolicy; cover: string };

/**
 * Учасник за юзернеймом. Хто заблокував глядача, для нього не існує; кого заблокував глядач — видно, щоб розблокувати.
 * chat — для вже розпочатої розмови: її видно й після блокування, щоб можна було поскаржитися на написане.
 */
export async function findMember(viewerId: string, username: string, { chat = false } = {}) {
  return q1<Member & { i_blocked: number; blocked_me: number; following: number; follows_me: number; followers: number; posts: number }>(
    `SELECT ${PERSON}, u.bio, u.interests, u.skills, u.dm_policy, u.cover,
            EXISTS (SELECT 1 FROM blocks WHERE blocker_id = u.id AND blocked_id = ?1) AS blocked_me,
            EXISTS (SELECT 1 FROM blocks WHERE blocker_id = ?1 AND blocked_id = u.id) AS i_blocked,
            EXISTS (SELECT 1 FROM follows WHERE follower_id = ?1 AND followee_id = u.id) AS following,
            EXISTS (SELECT 1 FROM follows WHERE follower_id = u.id AND followee_id = ?1) AS follows_me,
            (SELECT COUNT(*) FROM follows WHERE followee_id = u.id) AS followers,
            (SELECT COUNT(*) FROM posts WHERE user_id = u.id AND parent_id IS NULL AND deleted = 0 AND hidden = 0) AS posts
       FROM users u WHERE u.username = ?2 AND u.status = 'active'
        AND (NOT EXISTS (SELECT 1 FROM blocks WHERE blocker_id = u.id AND blocked_id = ?1)${chat ? ` OR ${TALK}` : ""})`,
    [viewerId, username.toLowerCase()],
  );
}

/** Люди з навичкою, яким можна написати просто зараз. Тож неповнолітніх дорослі тут не бачать, і навпаки. */
export async function peopleWithSkill(viewerId: string, skill: string): Promise<Person[]> {
  const rows = await q<PersonRow>(
    `SELECT ${PERSON} FROM users u WHERE EXISTS (SELECT 1 FROM json_each(u.skills) WHERE value = ?2) AND ${mayWrite()} ORDER BY u.last_login_at DESC LIMIT 50`,
    [viewerId, skill],
  );
  return rows.map(toPerson);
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
  pid: number; text: string; slug: string | null; parent_id: number | null; created_at: string; hidden: number; deleted: number; team: number; roles: string; found: number;
  user_id: string | null; likes: number; replies: number; liked: number; visible: number; can_write: number;
};
/** Відповідь зникає для всіх, щойно хтось із двох заблокував іншого: образа не висітиме під дописом того, хто її вже не бачить. */
const VISIBLE = `(p.deleted = 0 AND u.status = 'active' AND (p.hidden = 0 OR p.user_id = ?1) AND ${noBlock("p.user_id")}
    AND NOT EXISTS (SELECT 1 FROM posts t WHERE t.id = p.parent_id AND NOT ${unblocked("t.user_id", "p.user_id")}))`;
const posts = () => `SELECT p.id AS pid, p.text, p.slug, p.parent_id, p.created_at, p.hidden, p.deleted, p.team, p.roles, p.found, p.user_id, ${PERSON},
    (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS likes,
    (SELECT COUNT(*) FROM posts r JOIN users x ON x.id = r.user_id
      WHERE r.parent_id = p.id AND r.hidden = 0 AND r.deleted = 0 AND x.status = 'active' AND ${noBlock("r.user_id")} AND ${unblocked("p.user_id", "r.user_id")}) AS replies,
    EXISTS (SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = ?1) AS liked,
    ${VISIBLE} AS visible,
    (p.team = 1 AND p.user_id != ?1 AND (${mayWrite()} OR ${TALK})) AS can_write
  FROM posts p LEFT JOIN users u ON u.id = p.user_id`;

async function toPosts(rows: PostRow[], viewerId: string): Promise<Post[]> {
  const titles = rows.some((r) => r.slug) ? new Map((await getOpportunities()).map((o) => [o.slug, o.title])) : new Map<string, string>();
  return rows.map((r) => {
    const id = Number(r.pid);
    // недоступний допис у гілці показуємо позначкою, без тексту й автора
    if (!r.visible) return { id, text: "", createdAt: r.created_at, parentId: r.parent_id, deleted: true, hidden: false, author: null, mine: false, likes: 0, replies: 0, liked: false, opp: null, team: false, roles: [], found: false, canWrite: false };
    return {
      id, text: r.text, createdAt: r.created_at, parentId: r.parent_id, deleted: false, hidden: Boolean(r.hidden), author: toPerson(r), mine: r.user_id === viewerId,
      team: Boolean(r.team), roles: pickSkills(JSON.parse(r.roles)), found: Boolean(r.found), canWrite: Boolean(r.can_write),
      likes: Number(r.likes), replies: Number(r.replies), liked: Boolean(r.liked),
      opp: r.slug && titles.has(r.slug) ? { slug: r.slug, title: titles.get(r.slug)! } : null,
    };
  });
}

/** Кого шукає команда, те ?1 і вміє. */
const FITS = "EXISTS (SELECT 1 FROM json_each(p.roles) r WHERE r.value IN (SELECT value FROM json_each((SELECT skills FROM users WHERE id = ?1))))";

/** fit — лише команди, яким потрібні навички глядача. */
export type FeedFilter = { kind: "all" } | { kind: "following" } | { kind: "team"; fit?: boolean } | { kind: "opp"; slug: string } | { kind: "user"; username: string };

export async function getFeed(viewerId: string, f: FeedFilter, before?: number): Promise<{ posts: Post[]; next: number | null }> {
  const args: InValue[] = [viewerId, before ?? Number.MAX_SAFE_INTEGER];
  let where = "p.parent_id IS NULL";
  if (f.kind === "following") where += " AND (p.user_id = ?1 OR p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?1))";
  if (f.kind === "team") where += ` AND p.team = 1 AND p.found = 0${f.fit ? ` AND p.user_id != ?1 AND ${FITS}` : ""}`;
  if (f.kind === "opp") { where += " AND p.slug = ?3"; args.push(f.slug); }
  if (f.kind === "user") { where += " AND u.username = ?3"; args.push(f.username); }
  const rows = await q<PostRow>(`${posts()} WHERE ${where} AND p.id < ?2 AND ${VISIBLE} ORDER BY p.id DESC LIMIT ${PAGE + 1}`, args);
  const page = rows.slice(0, PAGE);
  return { posts: await toPosts(page, viewerId), next: rows.length > PAGE ? Number(page[PAGE - 1].pid) : null };
}

const TEAM_DAYS = 60;
/** Свіжі пошуки команди, які стосуються глядача: про збережену можливість або де потрібні його навички. */
export async function getTeamsFor(viewerId: string, slugs: string[]): Promise<Post[]> {
  const rows = await q<PostRow>(
    `${posts()} WHERE p.team = 1 AND p.found = 0 AND p.parent_id IS NULL AND p.user_id != ?1 AND p.created_at > ?3 AND ${VISIBLE}
      AND (p.slug IN (SELECT value FROM json_each(?2)) OR ${FITS}) ORDER BY p.id DESC LIMIT 3`,
    [viewerId, JSON.stringify(slugs), new Date(Date.now() - TEAM_DAYS * 86400_000).toISOString()],
  );
  return toPosts(rows, viewerId);
}

/** Скільки людей шукають команду для можливості. Показуємо і гостям, тому лише число. */
export async function countTeams(slug: string) {
  const r = await q1<{ n: number }>(
    "SELECT COUNT(DISTINCT p.user_id) AS n FROM posts p JOIN users u ON u.id = p.user_id WHERE p.slug = ? AND p.team = 1 AND p.found = 0 AND p.hidden = 0 AND p.deleted = 0 AND u.status = 'active'",
    [slug],
  );
  return Number(r?.n ?? 0);
}

/** Допис, ланцюжок того, на що він відповідає, і відповіді. */
export async function getThread(viewerId: string, id: number) {
  const get = (x: number) => q1<PostRow>(`${posts()} WHERE p.id = ?2`, [viewerId, x]);
  const row = await get(id);
  if (!row || !row.visible) return null;
  const chain: PostRow[] = [];
  for (let p = row.parent_id; p !== null && chain.length < 10; ) {
    const up = await get(p);
    if (!up) break;
    chain.unshift(up);
    p = up.parent_id;
  }
  const replies = await q<PostRow>(`${posts()} WHERE p.parent_id = ?2 AND ${VISIBLE} ORDER BY p.id LIMIT 200`, [viewerId, id]);
  const all = await toPosts([...chain, row, ...replies], viewerId);
  return { parents: all.slice(0, chain.length), post: all[chain.length], replies: all.slice(chain.length + 1) };
}

export async function visiblePost(viewerId: string, id: number) {
  if (!Number.isSafeInteger(id)) return undefined;
  const r = await q1<PostRow>(`${posts()} WHERE p.id = ?2`, [viewerId, id]);
  return r?.visible ? r : undefined;
}

/** Згадані в дописі дізнаються про це. Незнайомий дорослий підлітка так не покличе, і навпаки: лише якщо той сам підписався. */
export async function saveMentions(authorId: string, postId: number, text: string) {
  const names = [...new Set([...text.matchAll(MENTION_RE)].map((m) => m[0].slice(1).toLowerCase()))].slice(0, 5);
  if (names.length === 0) return;
  await run(
    `INSERT OR IGNORE INTO mentions (post_id, user_id) SELECT ?2, u.id FROM users u
      WHERE u.id != ?1 AND u.username IN (SELECT value FROM json_each(?3)) AND (${sameAge()} OR ${FOLLOWS_ME})`,
    [authorId, postId, JSON.stringify(names)],
  );
}

/* ---------- Активність ---------- */

const ACTIVITY = `
  SELECT 'like' AS kind, l.user_id AS actor, l.post_id AS post_id, l.created_at AS at FROM post_likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id != ?1
  UNION ALL SELECT 'reply', r.user_id, r.id, r.created_at FROM posts r JOIN posts p ON p.id = r.parent_id WHERE p.user_id = ?1 AND r.user_id != ?1 AND r.hidden = 0 AND r.deleted = 0
  UNION ALL SELECT 'mention', m.user_id, m.id, m.created_at FROM mentions x JOIN posts m ON m.id = x.post_id WHERE x.user_id = ?1 AND m.user_id != ?1 AND m.hidden = 0 AND m.deleted = 0
    AND NOT EXISTS (SELECT 1 FROM posts p WHERE p.id = m.parent_id AND (p.user_id = ?1 OR NOT ${unblocked("p.user_id", "m.user_id")}))
  UNION ALL SELECT 'follow', f.follower_id, NULL, f.created_at FROM follows f WHERE f.followee_id = ?1`;

export type Activity = { kind: "like" | "reply" | "mention" | "follow"; person: Person; postId: number | null; text: string; at: string; fresh: boolean };

export async function getActivity(userId: string): Promise<Activity[]> {
  const rows = await q<PersonRow & { kind: Activity["kind"]; post_id: number | null; at: string; text: string | null; fresh: number }>(
    `SELECT a.kind, a.post_id, a.at, p.text, a.at > COALESCE((SELECT activity_seen_at FROM users WHERE id = ?1), '') AS fresh, ${PERSON}
       FROM (${ACTIVITY}) a JOIN users u ON u.id = a.actor LEFT JOIN posts p ON p.id = a.post_id
      WHERE u.status = 'active' AND u.username IS NOT NULL AND ${noBlock("a.actor")} ORDER BY a.at DESC LIMIT 50`,
    [userId],
  );
  return rows.map((r) => ({ kind: r.kind, person: toPerson(r), postId: r.post_id, text: r.text ?? "", at: r.at, fresh: Boolean(r.fresh) }));
}

/** Розмову ховає лише той, хто заблокував. Заблокований її бачить: там може бути те, на що треба поскаржитися. */
const notBlockedByMe = (col: string) => `NOT EXISTS (SELECT 1 FROM blocks WHERE blocker_id = ?1 AND blocked_id = ${col})`;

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
          AND NOT (c.state = 'declined' AND c.started_by != ?1) AND ${notBlockedByMe("m.user_id")}`,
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

export async function canStartChat(from: SessionUser, to: { id: string }): Promise<boolean> {
  return Boolean(from.username) && Boolean((await q1<{ ok: number }>(`SELECT ${mayWrite()} AS ok FROM users u WHERE u.id = ?2`, [from.id, to.id]))?.ok);
}

/** Стан розмови очима того, хто дивиться. Про відхилення автор запиту не дізнається. */
export async function chatState(me: SessionUser, other: { id: string }, c: Conversation | undefined): Promise<ChatState> {
  if (await blockedBetween(me.id, other.id)) return "closed";
  if (!c) return (await canStartChat(me, other)) ? "none" : "closed";
  if (c.state === "open") return "open";
  if (c.started_by === me.id) return "request";
  return c.state === "request" ? "incoming" : "open"; // після відмови можна написати й так відкрити розмову
}

export async function getMessages(c: Conversation, meId: string, after = 0): Promise<Message[]> {
  const rows = await q<{ id: number; user_id: string; text: string; created_at: string; post_id: number | null; post: string | null }>(
    `SELECT m.*, p.text AS post FROM (SELECT id, user_id, text, created_at, post_id FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id DESC LIMIT 200) m
       LEFT JOIN posts p ON p.id = m.post_id AND p.deleted = 0 AND p.hidden = 0 ORDER BY m.id`,
    [c.id, after],
  );
  return rows.map((r) => ({ id: Number(r.id), mine: r.user_id === meId, text: r.text, createdAt: r.created_at, post: r.post ? { id: Number(r.post_id), text: r.post } : null }));
}

export async function markSeen(c: Conversation, meId: string, lastId: number) {
  const col = c.user_a === meId ? "seen_a" : "seen_b";
  await run(`UPDATE conversations SET ${col} = ? WHERE id = ? AND ${col} < ?`, [lastId, c.id, lastId]);
}

export type Dialog = { person: Person; last: string; lastMine: boolean; at: string; unread: boolean; request: boolean };

export async function listDialogs(meId: string): Promise<Dialog[]> {
  const rows = await q<PersonRow & { text: string; at: string; sender: string; mid: number; seen: number; state: string; started_by: string; blocked_me: number }>(
    `SELECT ${PERSON}, m.text, m.created_at AS at, m.user_id AS sender, m.id AS mid, c.state, c.started_by,
            CASE WHEN c.user_a = ?1 THEN c.seen_a ELSE c.seen_b END AS seen,
            EXISTS (SELECT 1 FROM blocks WHERE blocker_id = u.id AND blocked_id = ?1) AS blocked_me
       FROM conversations c
       JOIN users u ON u.id = CASE WHEN c.user_a = ?1 THEN c.user_b ELSE c.user_a END
       JOIN messages m ON m.id = (SELECT MAX(id) FROM messages WHERE conversation_id = c.id)
      WHERE (c.user_a = ?1 OR c.user_b = ?1) AND u.status = 'active' AND u.username IS NOT NULL
        AND NOT (c.state = 'declined' AND c.started_by != ?1) AND ${notBlockedByMe("u.id")}
      ORDER BY m.id DESC LIMIT 100`,
    [meId],
  );
  return rows.map((r) => ({
    person: toPerson(r), last: r.text, lastMine: r.sender === meId, at: r.at,
    unread: r.sender !== meId && Number(r.mid) > Number(r.seen), request: r.state === "request" && r.started_by !== meId && !r.blocked_me,
  }));
}
