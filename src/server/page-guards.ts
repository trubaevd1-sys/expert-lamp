import "server-only";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "./auth";

/** Для сторінок кабінету: гість → на вхід, новий користувач → на анкету. */
export async function requireUserPage(opts: { allowNew?: boolean } = {}): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u) redirect("/uviyty");
  if (!u.onboarded && !opts.allowNew) redirect("/kabinet/start");
  return u;
}

/**
 * Для сторінок адмінки. Викликати ПЕРШИМ рядком кожної сторінки:
 * layout і page рендеряться окремо, тому перевірки в layout недостатньо.
 */
export async function requireAdminPage(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u || u.role !== "admin") notFound();
  return u;
}
