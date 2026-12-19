import { getSessionUser } from "@/server/auth";
import { getApplications } from "@/server/account";

/** Мінімум даних для шапки сайту. */
export async function GET() {
  const u = await getSessionUser();
  const body = u
    ? {
        user: {
          firstName: u.firstName,
          initials: ((u.firstName[0] ?? "") + (u.lastName[0] ?? "")).toUpperCase() || "Я",
          avatar: u.hasAvatar ? `/api/avatar/${u.id}?v=${u.avatarVersion}` : null,
          username: u.username,
          role: u.role,
          onboarded: u.onboarded,
          skills: u.skills,
          tracked: (await getApplications(u.id)).map((a) => a.slug),
        },
      }
    : { user: null };
  return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
