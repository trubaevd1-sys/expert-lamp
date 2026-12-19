import "server-only";
import { q, q1 } from "./db";

export async function getStats() {
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
  const [users, newUsers, admins, opps, published, saved, apps, minors] = await Promise.all([
    q1<{ n: number }>("SELECT COUNT(*) n FROM users WHERE onboarded = 1"),
    q1<{ n: number }>("SELECT COUNT(*) n FROM users WHERE onboarded = 1 AND created_at > ?", [weekAgo]),
    q1<{ n: number }>("SELECT COUNT(*) n FROM users WHERE role = 'admin'"),
    q1<{ n: number }>("SELECT COUNT(*) n FROM opportunities"),
    q1<{ n: number }>("SELECT COUNT(*) n FROM opportunities WHERE published = 1"),
    q1<{ n: number }>("SELECT COUNT(*) n FROM saved"),
    q1<{ n: number }>("SELECT COUNT(*) n FROM applications"),
    q1<{ n: number }>("SELECT COUNT(*) n FROM users WHERE guardian_consent = 1"),
  ]);
  const top = await q<{ slug: string; n: number }>(
    "SELECT slug, COUNT(*) n FROM (SELECT slug FROM saved UNION ALL SELECT slug FROM applications) GROUP BY slug ORDER BY n DESC LIMIT 5",
  );
  const n = (r?: { n: number }) => Number(r?.n ?? 0);
  return {
    users: n(users), newUsers: n(newUsers), admins: n(admins), opps: n(opps), published: n(published),
    saved: n(saved), apps: n(apps), guardian: n(minors), top: top.map((t) => ({ slug: t.slug, n: Number(t.n) })),
  };
}

export type AdminUser = {
  id: string; email: string | null; phone: string | null; first_name: string; last_name: string;
  birth_date: string | null; role: string; status: string; onboarded: number; created_at: string; last_login_at: string | null;
};

export async function listUsers(search: string) {
  // lower() у SQLite не розуміє кирилиці, тому шукаємо в JS
  const s = search.trim().toLocaleLowerCase("uk");
  const rows = await q<AdminUser>(
    `SELECT id, email, phone, first_name, last_name, birth_date, role, status, onboarded, created_at, last_login_at
       FROM users
      ORDER BY created_at DESC LIMIT 5000`,
  );
  return rows
    .filter((u) => !s || `${u.first_name} ${u.last_name} ${u.email ?? ""} ${u.phone ?? ""}`.toLocaleLowerCase("uk").includes(s))
    .slice(0, 200);
}

export async function listAudit(limit = 200) {
  return q<{ id: number; actor_id: string | null; action: string; target: string | null; meta: string | null; created_at: string; actor: string | null }>(
    `SELECT a.id, a.actor_id, a.action, a.target, a.meta, a.created_at, trim(u.first_name || ' ' || u.last_name) AS actor
       FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT ?`,
    [limit],
  );
}

export async function getLinkChecks() {
  const rows = await q<{ slug: string; url: string; status: number | null; ok: number; error: string | null; checked_at: string }>(
    "SELECT slug, url, status, ok, error, checked_at FROM link_checks",
  );
  return new Map(rows.map((r) => [r.slug, r]));
}

export async function getOpportunityMeta() {
  const rows = await q<{ slug: string; updated_at: string; updated_by: string | null }>("SELECT slug, updated_at, updated_by FROM opportunities");
  return new Map(rows.map((r) => [r.slug, r]));
}

export type Report = { id: number; slug: string; reason: string; text: string; created_at: string; handled_at: string | null };

export async function listReports() {
  return q<Report>("SELECT id, slug, reason, text, created_at, handled_at FROM reports ORDER BY handled_at IS NOT NULL, id DESC LIMIT 200");
}

export async function countOpenReports() {
  return Number((await q1<{ n: number }>("SELECT COUNT(*) n FROM reports WHERE handled_at IS NULL"))?.n ?? 0);
}

export type ContentReport = {
  kind: "post" | "message" | "user"; target_id: string; author_id: string | null; n: number; reasons: string; snapshot: string;
  last_at: string; handled: number; username: string | null; status: string | null; hidden: number | null;
  first_name: string | null; bio: string | null; has_avatar: number; avatar_version: number; total: number;
};

/** Скарги на одне й те саме зібрано разом. hidden === null — не допис або його вже видалено; total — на скільки всього цього автора скаржилися. */
export async function listContentReports() {
  return q<ContentReport>(
    `SELECT r.kind, r.target_id, MAX(r.author_id) AS author_id, COUNT(*) AS n, GROUP_CONCAT(DISTINCT r.reason) AS reasons, MAX(r.snapshot) AS snapshot,
            MAX(r.created_at) AS last_at, r.handled_at IS NOT NULL AS handled, u.username, u.status, p.hidden,
            u.first_name, u.bio, u.avatar IS NOT NULL AS has_avatar, u.avatar_version,
            (SELECT COUNT(DISTINCT x.kind || ':' || x.target_id) FROM content_reports x WHERE x.author_id = r.author_id) AS total
       FROM content_reports r LEFT JOIN users u ON u.id = r.author_id
       LEFT JOIN posts p ON r.kind = 'post' AND p.id = CAST(r.target_id AS INTEGER) AND p.deleted = 0
      GROUP BY r.kind, r.target_id, handled ORDER BY handled, last_at DESC LIMIT 200`,
  );
}

export async function countContentReports() {
  return Number((await q1<{ n: number }>("SELECT COUNT(DISTINCT kind || ':' || target_id) n FROM content_reports WHERE handled_at IS NULL"))?.n ?? 0);
}
