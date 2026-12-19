import type { Metadata } from "next";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { chatState, findConversation, findMember, getMessages, toPerson, visiblePost } from "@/server/community";
import { Loading } from "@/components/AppPage";
import { NotHere } from "@/components/community/NotHere";
import { Chat } from "./Chat";

export const metadata: Metadata = { title: "Розмова" };

async function Content({ params, searchParams }: PageProps<"/kabinet/povidomlennia/[username]">) {
  const me = await requireCommunityPage();
  const { username } = await params;
  const m = await findMember(me.id, username, { chat: true });
  if (!m || m.id === me.id) return <NotHere text="Такого профілю немає або він тобі недоступний." />;
  const c = await findConversation(me.id, m.id);
  const { dopys } = await searchParams; // відгук на допис про пошук команди
  const post = typeof dopys === "string" ? await visiblePost(me.id, Number(dopys)) : undefined;
  const about = post?.team && post.user_id === m.id ? { id: Number(post.pid), text: post.text } : null;
  return <Chat key={m.username} person={toPerson(m)} initial={c ? await getMessages(c, me.id) : []} initialState={await chatState(me, m, c)} initialAbout={about} />;
}

export default function ChatPage(props: PageProps<"/kabinet/povidomlennia/[username]">) {
  return (
    <div className="mx-auto -mb-8 max-w-2xl lg:mb-0 lg:pt-8">
      <h1 className="sr-only">Розмова</h1>
      <div className="surface"><Suspense fallback={<Loading />}><Content {...props} /></Suspense></div>
    </div>
  );
}
