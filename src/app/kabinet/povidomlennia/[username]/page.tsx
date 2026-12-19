import type { Metadata } from "next";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { chatState, findConversation, findMember, getMessages, toPerson } from "@/server/community";
import { Loading } from "@/components/AppPage";
import { NotHere } from "@/components/community/NotHere";
import { Chat } from "./Chat";

export const metadata: Metadata = { title: "Розмова" };

async function Content({ params }: Pick<PageProps<"/kabinet/povidomlennia/[username]">, "params">) {
  const me = await requireCommunityPage();
  const { username } = await params;
  const m = await findMember(me.id, username);
  if (!m || m.id === me.id) return <NotHere text="Такого профілю немає або він тобі недоступний." />;
  const c = await findConversation(me.id, m.id);
  return <Chat key={m.username} person={toPerson(m)} initial={c ? await getMessages(c, me.id) : []} initialState={await chatState(me, m, c)} />;
}

export default function ChatPage({ params }: PageProps<"/kabinet/povidomlennia/[username]">) {
  return (
    <div className="mx-auto -mb-8 max-w-2xl lg:mb-0 lg:pt-8">
      <h1 className="sr-only">Розмова</h1>
      <div className="surface"><Suspense fallback={<Loading />}><Content params={params} /></Suspense></div>
    </div>
  );
}
