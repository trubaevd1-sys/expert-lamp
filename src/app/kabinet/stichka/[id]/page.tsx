import type { Metadata } from "next";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getThread } from "@/server/community";
import { AppPage, Loading } from "@/components/AppPage";
import { Composer } from "@/components/community/Composer";
import { PostCard } from "@/components/community/PostCard";
import { NotHere } from "@/components/community/NotHere";

export const metadata: Metadata = { title: "Допис" };

async function Content({ params }: Pick<PageProps<"/kabinet/stichka/[id]">, "params">) {
  const u = await requireCommunityPage();
  const { id } = await params;
  const t = /^\d{1,15}$/.test(id) ? await getThread(u.id, Number(id)) : null;
  if (!t) return <NotHere text="Цього допису немає або він тобі недоступний." />;
  const now = new Date().toISOString();
  return (
    <>
      {t.parents.map((p) => <PostCard key={p.id} p={p} now={now} line />)}
      <PostCard key={t.post.id} p={t.post} now={now} main />
      <section aria-labelledby="replies" className="border-t border-line">
        <h2 id="replies" className="sr-only">Відповіді</h2>
        <Composer key={t.post.id} parentId={t.post.id} placeholder={`Відповідь для @${t.post.author!.username}`} />
        <ul className="divide-y divide-line">{t.replies.map((p) => <li key={p.id}><PostCard p={p} now={now} /></li>)}</ul>
      </section>
    </>
  );
}

export default function ThreadPage({ params }: PageProps<"/kabinet/stichka/[id]">) {
  return (
    <AppPage title="Допис" back={{ href: "/kabinet/stichka", label: "До стрічки" }}>
      <Suspense fallback={<Loading />}><Content params={params} /></Suspense>
    </AppPage>
  );
}
