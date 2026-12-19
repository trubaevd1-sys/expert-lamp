import { getSessionUser } from "@/server/auth";
import { chatState, findConversation, findMember, getMessages, markSeen } from "@/server/community";

/** Нові повідомлення розмови: ?after=<id останнього>. Сторінка питає раз на кілька секунд. */
export async function GET(req: Request, ctx: RouteContext<"/api/povidomlennia/[username]">) {
  const me = await getSessionUser();
  const { username } = await ctx.params;
  const other = me?.username ? await findMember(me.id, username, { chat: true }) : undefined;
  if (!me || !other || other.id === me.id) return new Response("Not found", { status: 404 });
  const c = await findConversation(me.id, other.id);
  const after = Number(new URL(req.url).searchParams.get("after")) || 0;
  const messages = c ? await getMessages(c, me.id, after) : [];
  if (c && messages.length) await markSeen(c, me.id, messages[messages.length - 1].id);
  return Response.json({ messages, state: await chatState(me, other, c) }, { headers: { "Cache-Control": "private, no-store" } });
}
