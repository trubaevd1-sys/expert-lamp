import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getThread } from "@/server/community";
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
      <section aria-labelledby="replies" className="mt-8">
        <h2 id="replies" className="mb-4 text-2xl">Відповіді</h2>
        <Composer key={t.post.id} parentId={t.post.id} placeholder={`Відповідь для @${t.post.author!.username}`} />
        <ul className="mt-5 space-y-4">{t.replies.map((p) => <li key={p.id}><PostCard p={p} now={now} /></li>)}</ul>
      </section>
    </>
  );
}

export default function ThreadPage({ params }: PageProps<"/kabinet/stichka/[id]">) {
  return (
    <div className="container-page max-w-3xl pt-8">
      <h1 className="sr-only">Допис</h1>
      <p className="mb-5"><Link href="/kabinet/stichka" className="link-underline font-bold">← До стрічки</Link></p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}><Content params={params} /></Suspense>
    </div>
  );
}
