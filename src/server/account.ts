/** Дані кабінету: збережене, трекер заявок, профіль. Усе прив'язано до поточної сесії. */
import "server-only";
import { q, q1, run } from "./db";

export const APP_STATUSES = {
  planned: "Планую",
  preparing: "Готую заявку",
  submitted: "Подано",
  waiting: "Чекаю результат",
  accepted: "Пройшов(-ла)!",
  rejected: "Не цього разу",
} as const;
export type AppStatus = keyof typeof APP_STATUSES;

export type ChecklistItem = { text: string; done: boolean };
export type Application = { slug: string; status: AppStatus; note: string; checklist: ChecklistItem[]; updatedAt: string };

export const DEFAULT_CHECKLIST: string[] = [
  "Уважно прочитати умови на офіційному сайті",
  "Перевірити дедлайн і часовий пояс",
  "Підготувати документи або портфоліо",
  "Подати заявку й зберегти підтвердження",
];

export async function getSaved(userId: string): Promise<string[]> {
  const rows = await q<{ slug: string }>("SELECT slug FROM saved WHERE user_id = ? ORDER BY created_at", [userId]);
  return rows.map((r) => r.slug);
}

export async function setSaved(userId: string, slug: string, on: boolean) {
  if (on) {
    await run("INSERT OR IGNORE INTO saved (user_id, slug, created_at) VALUES (?, ?, ?)", [userId, slug, new Date().toISOString()]);
  } else {
    await run("DELETE FROM saved WHERE user_id = ? AND slug = ?", [userId, slug]);
  }
}

export async function getApplications(userId: string): Promise<Application[]> {
  const rows = await q<{ slug: string; status: string; note: string; checklist: string; updated_at: string }>(
    "SELECT slug, status, note, checklist, updated_at FROM applications WHERE user_id = ? ORDER BY updated_at DESC",
    [userId],
  );
  return rows.map((r) => ({
    slug: r.slug,
    status: (r.status in APP_STATUSES ? r.status : "planned") as AppStatus,
    note: r.note,
    checklist: safeJson<ChecklistItem[]>(r.checklist, []),
    updatedAt: r.updated_at,
  }));
}

export async function getApplication(userId: string, slug: string) {
  return (await getApplications(userId)).find((a) => a.slug === slug);
}

export async function upsertApplication(userId: string, slug: string, patch: Partial<Omit<Application, "slug" | "updatedAt">>) {
  const now = new Date().toISOString();
  const cur = await q1("SELECT 1 FROM applications WHERE user_id = ? AND slug = ?", [userId, slug]);
  if (!cur) {
    await run("INSERT INTO applications (user_id, slug, status, note, checklist, updated_at) VALUES (?, ?, ?, ?, ?, ?)", [
      userId,
      slug,
      patch.status ?? "planned",
      patch.note ?? "",
      JSON.stringify(patch.checklist ?? DEFAULT_CHECKLIST.map((text) => ({ text, done: false }))),
      now,
    ]);
    return;
  }
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if (patch.status) { sets.push("status = ?"); args.push(patch.status); }
  if (patch.note !== undefined) { sets.push("note = ?"); args.push(patch.note); }
  if (patch.checklist) { sets.push("checklist = ?"); args.push(JSON.stringify(patch.checklist)); }
  sets.push("updated_at = ?"); args.push(now);
  await run(`UPDATE applications SET ${sets.join(", ")} WHERE user_id = ? AND slug = ?`, [...args, userId, slug]);
}

export async function deleteApplication(userId: string, slug: string) {
  await run("DELETE FROM applications WHERE user_id = ? AND slug = ?", [userId, slug]);
}

function safeJson<T>(s: string, fallback: T): T {
  try { return JSON.parse(s) as T; } catch { return fallback; }
}
