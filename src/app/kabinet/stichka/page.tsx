import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getFeed, type FeedFilter } from "@/server/community";
import { getOpportunity } from "@/lib/data";
import { Composer } from "@/components/community/Composer";
import { Feed } from "@/components/community/Feed";
import { IconSearch } from "@/components/icons";

export const metadata: Metadata = { title: "Стрічка" };

async function Content({ searchParams }: Pick<PageProps<"/kabinet/stichka">, "searchParams">) {
  const u = await requireCommunityPage();
  const sp = await searchParams;
  const opp = typeof sp.m === "string" ? await getOpportunity(sp.m) : undefined;
  const filter: FeedFilter = opp ? { kind: "opp", slug: opp.slug } : sp.v === "pidpysky" ? { kind: "following" } : { kind: "all" };
  const feed = await getFeed(u.id, filter);
  const tab = (on: boolean) => `inline-flex min-h-11 items-center rounded-full border-2 border-ink px-4 font-bold ${on ? "bg-ink text-white" : "bg-white hover:bg-lime"}`;
  return (
    <>
      {opp ? (
        <p className="mb-5"><Link href="/kabinet/stichka" className="link-underline font-bold">← Уся стрічка</Link></p>
      ) : (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <nav aria-label="Яку стрічку показати" className="flex gap-2">
            <Link href="/kabinet/stichka" aria-current={filter.kind === "all" ? "page" : undefined} className={tab(filter.kind === "all")}>Усі</Link>
            <Link href="/kabinet/stichka?v=pidpysky" aria-current={filter.kind === "following" ? "page" : undefined} className={tab(filter.kind === "following")}>Підписки</Link>
          </nav>
          <Link href="/kabinet/liudy" className={`${tab(false)} gap-2 sm:ml-auto`}><IconSearch className="size-4" /> Знайти людину</Link>
        </div>
      )}
      <Composer key={opp?.slug ?? "all"} opp={opp && { slug: opp.slug, title: opp.title }} placeholder={opp ? "Шукаєш команду? Маєш питання?" : "Що нового? Шукаєш команду, маєш ідею чи питання?"} />
      <div className="mt-6">
        <Feed key={JSON.stringify(filter)} posts={feed.posts} next={feed.next} filter={filter} now={new Date().toISOString()}
          empty={filter.kind === "following" ? "Тут будуть дописи людей, на яких ти підпишешся." : opp ? "Про цю можливість ще не писали. Почни розмову!" : "Поки тихо. Напиши перший допис!"} />
      </div>
    </>
  );
}

export default function FeedPage({ searchParams }: PageProps<"/kabinet/stichka">) {
  return (
    <div className="container-page max-w-3xl pt-8 md:pt-10">
      <h1 className="mb-6 text-[clamp(2.2rem,6vw,3.5rem)]">Стрічка</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}><Content searchParams={searchParams} /></Suspense>
    </div>
  );
}
