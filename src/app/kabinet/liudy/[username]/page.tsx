import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { chatState, findConversation, findMember, getFeed, toPerson } from "@/server/community";
import { getDirections } from "@/lib/data";
import { pickSkills } from "@/lib/community";
import { plural } from "@/lib/format";
import { Loading } from "@/components/AppPage";
import { Feed } from "@/components/community/Feed";
import { ProfileHeader } from "@/components/community/ProfileHeader";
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
    <div className="surface md:mt-6 lg:mt-8">
      <ProfileHeader cover={m.cover} avatar={p.avatar} initials={p.initials} name={p.name} username={p.username} bio={m.bio} interests={getDirections().filter((d) => interests.includes(d.slug)).map((d) => d.title)} skills={pickSkills(JSON.parse(m.skills))}
        meta={<p><b className="text-ink">{n}</b> {plural(n, "підписник", "підписники", "підписників")}{Boolean(m.follows_me) && !own && <span className="tag ml-2 bg-lime text-ink">Читає тебе</span>}</p>}
        actions={own
          ? <div className="flex flex-wrap gap-2"><Link href="/kabinet/profil" className="app-btn">Змінити профіль</Link><Link href="/kabinet/spilnota" className="app-btn">Приватність</Link></div>
          : <ProfileActions username={p.username} following={Boolean(m.following)} blocked={Boolean(m.i_blocked)} canWrite={canWrite} hasChat={Boolean(conv)} />} />
      <section aria-labelledby="posts" className="border-t border-line">
        <h2 id="posts" className="px-5 pb-1 pt-5 text-xl md:px-7">Дописи</h2>
        <Feed posts={feed.posts} next={feed.next} filter={filter} now={new Date().toISOString()} empty={m.i_blocked ? "Цю людину заблоковано." : "Дописів ще немає."} />
      </section>
    </div>
  );
}

export default function PersonPage({ params }: PageProps<"/kabinet/liudy/[username]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<Loading className="mt-8 h-96 rounded-3xl bg-white" />}><Content params={params} /></Suspense>
    </div>
  );
}
