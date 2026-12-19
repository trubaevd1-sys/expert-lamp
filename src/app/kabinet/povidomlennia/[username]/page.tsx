import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { chatState, findConversation, findMember, getMessages, toPerson } from "@/server/community";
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
    <div className="container-page max-w-3xl pt-6">
      <p className="mb-4"><Link href="/kabinet/povidomlennia" className="link-underline font-bold">← Усі розмови</Link></p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}><Content params={params} /></Suspense>
    </div>
  );
}
