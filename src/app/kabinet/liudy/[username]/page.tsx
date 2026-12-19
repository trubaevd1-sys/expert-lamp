import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { chatState, findConversation, findMember, getFeed, toPerson } from "@/server/community";
import { getDirections } from "@/lib/data";
import { Avatar } from "@/components/Avatar";
import { Feed } from "@/components/community/Feed";
import { NotHere } from "@/components/community/NotHere";
import { ProfileActions } from "./ProfileActions";

export const metadata: Metadata = { title: "Профіль учасника" };

async function Content({ params }: Pick<PageProps<"/kabinet/liudy/[username]">, "params">) {
  const me = await requireCommunityPage();
  const { username } = await params;
  const m = await findMember(me.id, username);
  if (!m) return <NotHere text="Такого профілю немає або він тобі недоступний." />;
  const p = toPerson(m);
  const own = m.id === me.id;
  const interests: string[] = JSON.parse(m.interests);
  const filter = { kind: "user" as const, username: p.username };
  const [feed, conv] = await Promise.all([m.i_blocked ? { posts: [], next: null } : getFeed(me.id, filter), own ? undefined : findConversation(me.id, m.id)]);
  const canWrite = !own && (await chatState(me, m, conv)) !== "closed";
  const n = Number(m.followers);
  return (
    <>
      <section className="rounded-3xl border-2 border-ink bg-lime p-5 md:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar src={p.avatar} initials={p.initials} size={96} className="bg-white shadow-[4px_4px_0_#0A0A0A]" />
          <div className="min-w-0 flex-1">
            <h1 className="break-all text-[clamp(1.8rem,6vw,3rem)]">{p.username}</h1>
            <p className="mt-2 font-semibold">{p.name} · підписників: {n}{Boolean(m.follows_me) && !own && <span className="tag ml-2 bg-white">Підписаний(-а) на тебе</span>}</p>
          </div>
        </div>
        {m.bio && <p className="mt-5 max-w-xl whitespace-pre-wrap [overflow-wrap:anywhere] text-lg">{m.bio}</p>}
        {interests.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Інтереси">
            {getDirections().filter((d) => interests.includes(d.slug)).map((d) => <li key={d.slug} className="tag border-2 border-ink bg-white">{d.title}</li>)}
          </ul>
        )}
        <div className="mt-6">
          {own
            ? <div className="flex flex-wrap gap-2"><Link href="/kabinet/profil" className="btn-ghost bg-white">Змінити профіль</Link><Link href="/kabinet/spilnota" className="btn-ghost bg-white">Юзернейм і приватність</Link></div>
            : <ProfileActions username={p.username} following={Boolean(m.following)} blocked={Boolean(m.i_blocked)} canWrite={canWrite} />}
        </div>
      </section>
      <section aria-labelledby="posts" className="mt-8">
        <h2 id="posts" className="mb-4 text-2xl">Дописи</h2>
        <Feed posts={feed.posts} next={feed.next} filter={filter} now={new Date().toISOString()} empty={m.i_blocked ? "Ти заблокував(-ла) цю людину." : "Дописів ще немає."} />
      </section>
    </>
  );
}

export default function PersonPage({ params }: PageProps<"/kabinet/liudy/[username]">) {
  return (
    <div className="container-page max-w-3xl pt-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}><Content params={params} /></Suspense>
    </div>
  );
}
