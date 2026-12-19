"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/server/auth";
import { audit, purgeUser, q, q1, run } from "@/server/db";
import { OPP_TAG } from "@/lib/data";
import { opportunitySchema, type Opportunity } from "@/lib/schema";
import { todayKyiv } from "@/lib/status";

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const opt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s === "" ? undefined : s;
};
const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s === "" ? undefined : Number(s);
};

export type SaveState = { ok: boolean; errors?: string[]; message?: string; slug?: string };

export async function saveOpportunityAction(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const admin = await requireAdmin();
  const isNew = fd.get("_new") === "1";
  const raw = {
    slug: String(fd.get("slug") ?? "").trim(),
    published: fd.get("published") === "on",
    title: String(fd.get("title") ?? "").trim(),
    summary: String(fd.get("summary") ?? "").trim(),
    about: String(fd.get("about") ?? "").split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
    organizer: opt(fd.get("organizer")),
    directions: fd.getAll("directions").map(String),
    kind: String(fd.get("kind") ?? ""),
    format: String(fd.get("format") ?? ""),
    location: opt(fd.get("location")),
    regions: fd.getAll("regions").length ? fd.getAll("regions").map(String) : undefined,
    ageMin: num(fd.get("ageMin")),
    ageMax: num(fd.get("ageMax")),
    ageNote: opt(fd.get("ageNote")),
    audience: lines(fd.get("audience")),
    conditions: lines(fd.get("conditions")),
    cost: opt(fd.get("cost")),
    opensAt: opt(fd.get("opensAt")),
    deadline: opt(fd.get("deadline")),
    deadlineNote: opt(fd.get("deadlineNote")),
    eventDate: opt(fd.get("eventDate")),
    endDate: opt(fd.get("endDate")),
    eventDateText: opt(fd.get("eventDateText")),
    manualStatus: opt(fd.get("manualStatus")),
    manualStatusNote: opt(fd.get("manualStatusNote")),
    sourceUrl: String(fd.get("sourceUrl") ?? "").trim(),
    sourceName: String(fd.get("sourceName") ?? "").trim(),
    checkedAt: String(fd.get("checkedAt") ?? "").trim(),
    flags: fd.getAll("flags").map(String),
    obligationNote: opt(fd.get("obligationNote")),
  };
  const parsed = opportunitySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".") || "форма"}: ${i.message}`) };
  }
  const o = parsed.data;
  const exists = await q1("SELECT 1 FROM opportunities WHERE slug = ?", [o.slug]);
  if (isNew && exists) return { ok: false, errors: [`slug: «${o.slug}» вже зайнятий`] };
  if (!isNew && !exists) return { ok: false, errors: ["Можливість не знайдено — можливо, її видалили"] };
  const now = new Date().toISOString();
  if (isNew) {
    await run("INSERT INTO opportunities (slug, published, data, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)", [
      o.slug, o.published ? 1 : 0, JSON.stringify(o), now, now, admin.id,
    ]);
  } else {
    await run("UPDATE opportunities SET published = ?, data = ?, updated_at = ?, updated_by = ? WHERE slug = ?", [
      o.published ? 1 : 0, JSON.stringify(o), now, admin.id, o.slug,
    ]);
  }
  await audit(admin.id, isNew ? "opportunity.create" : "opportunity.update", o.slug, { published: o.published });
  updateTag(OPP_TAG);
  return { ok: true, message: isNew ? "Створено" : "Збережено", slug: o.slug };
}

async function loadOpp(slug: string): Promise<Opportunity | null> {
  const row = await q1<{ data: string; published: number }>("SELECT data, published FROM opportunities WHERE slug = ?", [slug]);
  if (!row) return null;
  return { ...JSON.parse(row.data), published: Boolean(row.published) };
}

export async function setPublishedAction(slug: string, published: boolean) {
  const admin = await requireAdmin();
  const o = await loadOpp(slug);
  if (!o) return { ok: false };
  o.published = published;
  await run("UPDATE opportunities SET published = ?, data = ?, updated_at = ?, updated_by = ? WHERE slug = ?", [
    published ? 1 : 0, JSON.stringify(o), new Date().toISOString(), admin.id, slug,
  ]);
  await audit(admin.id, published ? "opportunity.publish" : "opportunity.unpublish", slug);
  updateTag(OPP_TAG);
  return { ok: true };
}

/** Адмін підтверджує, що звірив умови з джерелом сьогодні. */
export async function markCheckedAction(slug: string) {
  const admin = await requireAdmin();
  const o = await loadOpp(slug);
  if (!o) return { ok: false };
  o.checkedAt = todayKyiv(new Date());
  await run("UPDATE opportunities SET data = ?, updated_at = ?, updated_by = ? WHERE slug = ?", [
    JSON.stringify(o), new Date().toISOString(), admin.id, slug,
  ]);
  await audit(admin.id, "opportunity.checked", slug, { checkedAt: o.checkedAt });
  updateTag(OPP_TAG);
  return { ok: true, checkedAt: o.checkedAt };
}

export async function deleteOpportunityAction(slug: string) {
  const admin = await requireAdmin();
  const o = await loadOpp(slug);
  if (!o) return { ok: false };
  await run("DELETE FROM opportunities WHERE slug = ?", [slug]);
  await run("DELETE FROM link_checks WHERE slug = ?", [slug]);
  await audit(admin.id, "opportunity.delete", slug, { title: o.title });
  updateTag(OPP_TAG);
  return { ok: true };
}

/** Перевіряє, чи відкриваються офіційні джерела (код відповіді). Умови все одно звіряє людина. */
export async function checkLinksAction() {
  const admin = await requireAdmin();
  const rows = await q<{ slug: string; data: string }>("SELECT slug, data FROM opportunities");
  const items = rows.map((r) => ({ slug: r.slug, url: (JSON.parse(r.data) as Opportunity).sourceUrl }));
  let broken = 0;
  const queue = [...items];
  async function worker() {
    for (let it = queue.shift(); it; it = queue.shift()) {
      let status: number | null = null;
      let error: string | null = null;
      try {
        const res = await fetch(it.url, {
          redirect: "follow",
          signal: AbortSignal.timeout(12_000),
          headers: { "User-Agent": "Mozilla/5.0 (compatible; WE-MOLOD-linkcheck/1.0)", Accept: "text/html,*/*" },
        });
        status = res.status;
        await res.body?.cancel();
      } catch (e) {
        error = (e as Error).name === "TimeoutError" ? "Час очікування вийшов" : (e as Error).message.slice(0, 120);
      }
      const ok = status !== null && status < 400;
      if (!ok) broken++;
      await run(
        "INSERT INTO link_checks (slug, url, status, ok, error, checked_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(slug) DO UPDATE SET url = excluded.url, status = excluded.status, ok = excluded.ok, error = excluded.error, checked_at = excluded.checked_at",
        [it.slug, it.url, status, ok ? 1 : 0, error, new Date().toISOString()],
      );
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  await audit(admin.id, "links.check", undefined, { total: items.length, broken });
  return { ok: true, total: items.length, broken };
}

/* ---------- Звернення про помилки ---------- */

export async function setReportDoneAction(id: number, done: boolean) {
  const admin = await requireAdmin();
  await run("UPDATE reports SET handled_at = ? WHERE id = ?", [done ? new Date().toISOString() : null, id]);
  await audit(admin.id, done ? "report.done" : "report.reopen", String(id));
  return { ok: true };
}

/* ---------- Модерація спільноти ---------- */

export async function hidePostAction(id: number, hidden: boolean) {
  const admin = await requireAdmin();
  await run("UPDATE posts SET hidden = ? WHERE id = ?", [hidden ? 1 : 0, id]);
  // повернутий допис уже перевірено: старі скарги більше не рахуються до автоматичного приховування
  if (!hidden) await run("UPDATE content_reports SET handled_at = ? WHERE kind = 'post' AND target_id = ? AND handled_at IS NULL", [new Date().toISOString(), String(id)]);
  await audit(admin.id, hidden ? "post.hide" : "post.show", String(id));
  return { ok: true };
}

/** Прибирає з профілю те, на що поскаржилися. */
export async function clearProfileAction(userId: string, what: "avatar" | "bio") {
  const admin = await requireAdmin();
  if (what === "avatar") await run("UPDATE users SET avatar = NULL, avatar_version = avatar_version + 1 WHERE id = ?", [userId]);
  else await run("UPDATE users SET bio = '' WHERE id = ?", [userId]);
  await audit(admin.id, what === "avatar" ? "user.clear_avatar" : "user.clear_bio", userId);
  return { ok: true };
}

export async function setContentReportDoneAction(kind: string, targetId: string, done: boolean) {
  const admin = await requireAdmin();
  await run(`UPDATE content_reports SET handled_at = ? WHERE kind = ? AND target_id = ? AND handled_at IS ${done ? "NULL" : "NOT NULL"}`, [done ? new Date().toISOString() : null, kind, targetId]);
  await audit(admin.id, done ? "content.done" : "content.reopen", `${kind}:${targetId}`);
  return { ok: true };
}

/* ---------- Користувачі ---------- */

export async function setRoleAction(userId: string, role: "user" | "admin") {
  const admin = await requireAdmin();
  if (userId === admin.id) return { ok: false, error: "Не можна змінити власну роль" };
  await run("UPDATE users SET role = ? WHERE id = ?", [role, userId]);
  await audit(admin.id, "user.role", userId, { role });
  return { ok: true };
}

export async function setUserStatusAction(userId: string, status: "active" | "blocked") {
  const admin = await requireAdmin();
  if (userId === admin.id) return { ok: false, error: "Не можна заблокувати себе" };
  await run("UPDATE users SET status = ? WHERE id = ?", [status, userId]);
  if (status === "blocked") await run("DELETE FROM sessions WHERE user_id = ?", [userId]);
  await audit(admin.id, status === "blocked" ? "user.block" : "user.unblock", userId);
  return { ok: true };
}

export async function deleteUserAction(userId: string) {
  const admin = await requireAdmin();
  if (userId === admin.id) return { ok: false, error: "Свій акаунт видали в кабінеті" };
  await purgeUser(userId);
  await audit(admin.id, "user.delete", userId);
  return { ok: true };
}
