import { getSessionUser } from "@/server/auth";
import { getUnread } from "@/server/community";

/** Лічильники для вкладок кабінету й шапки. */
export async function GET() {
  const u = await getSessionUser();
  const body = u?.username ? await getUnread(u.id) : { messages: 0, activity: 0 };
  return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
