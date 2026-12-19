import { getSessionUser } from "@/server/auth";
import { q } from "@/server/db";
import { getApplications, getSaved } from "@/server/account";

/** Експорт усіх даних акаунта (право на доступ до своїх даних). */
export async function GET() {
  const u = await getSessionUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const sessions = await q("SELECT created_at, expires_at, user_agent FROM sessions WHERE user_id = ?", [u.id]);
  const data = {
    exportedAt: new Date().toISOString(),
    profile: { ...u, hasAvatar: undefined, avatarVersion: undefined, avatar: u.hasAvatar ? "фото збережене (WebP, 256×256)" : null },
    saved: await getSaved(u.id),
    applications: await getApplications(u.id),
    remindersSent: await q("SELECT slug, kind, deadline, sent_at FROM reminder_log WHERE user_id = ?", [u.id]),
    community: {
      previousUsername: (await q<{ last_username: string | null }>("SELECT last_username FROM users WHERE id = ?", [u.id]))[0].last_username,
      posts: await q("SELECT id, parent_id, text, slug, team, roles, found, created_at FROM posts WHERE user_id = ?", [u.id]),
      likes: await q("SELECT post_id, created_at FROM post_likes WHERE user_id = ?", [u.id]),
      follows: await q("SELECT x.username, f.created_at FROM follows f JOIN users x ON x.id = f.followee_id WHERE f.follower_id = ?", [u.id]),
      blocked: await q("SELECT x.username, b.created_at FROM blocks b JOIN users x ON x.id = b.blocked_id WHERE b.blocker_id = ?", [u.id]),
      sentMessages: await q(
        `SELECT x.username AS recipient, m.text, m.created_at FROM messages m JOIN conversations c ON c.id = m.conversation_id
           JOIN users x ON x.id = CASE WHEN c.user_a = ?1 THEN c.user_b ELSE c.user_a END WHERE m.user_id = ?1 ORDER BY m.id`,
        [u.id],
      ),
    },
    sessions,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="we-molod-my-data.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
