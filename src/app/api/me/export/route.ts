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
