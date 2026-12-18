import { getSessionUser } from "@/server/auth";
import { q1 } from "@/server/db";

/** Фото профілю бачить тільки власник і адміністратори. */
export async function GET(_req: Request, ctx: RouteContext<"/api/avatar/[id]">) {
  const { id } = await ctx.params;
  const me = await getSessionUser();
  if (!me || (me.id !== id && me.role !== "admin")) return new Response("Not found", { status: 404 });
  const row = await q1<{ avatar: ArrayBuffer | null }>("SELECT avatar FROM users WHERE id = ?", [id]);
  if (!row?.avatar) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.avatar), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
