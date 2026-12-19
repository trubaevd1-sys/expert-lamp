import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getFeed, type FeedFilter } from "@/server/community";
import { getOpportunity } from "@/lib/data";
import { Composer } from "@/components/community/Composer";
import { Feed } from "@/components/community/Feed";
import { AppPage, LineTabs, Loading } from "@/components/AppPage";
import { IconSearch } from "@/components/icons";

export const metadata: Metadata = { title: "Стрічка" };

async function Content({ searchParams }: Pick<PageProps<"/kabinet/stichka">, "searchParams">) {
  const u = await requireCommunityPage();
  const sp = await searchParams;
  const opp = typeof sp.m === "string" ? await getOpportunity(sp.m) : undefined;
  const filter: FeedFilter = opp ? { kind: "opp", slug: opp.slug } : sp.v === "pidpysky" ? { kind: "following" } : { kind: "all" };
  const feed = await getFeed(u.id, filter);
  return (
    <>
      {!opp && <LineTabs label="Яку стрічку показати" active={filter.kind === "following" ? "/kabinet/stichka?v=pidpysky" : "/kabinet/stichka"} tabs={[["/kabinet/stichka", "Для всіх"], ["/kabinet/stichka?v=pidpysky", "Підписки"]]} />}
      <Composer key={opp?.slug ?? "all"} opp={opp && { slug: opp.slug, title: opp.title }} placeholder={opp ? "Шукаєш команду? Маєш питання?" : "Що нового?"} />
      <Feed key={JSON.stringify(filter)} posts={feed.posts} next={feed.next} filter={filter} now={new Date().toISOString()}
        empty={filter.kind === "following" ? "Тут будуть дописи людей, на яких ти підпишешся." : opp ? "Про цю можливість ще не писали. Почни розмову!" : "Поки тихо. Напиши перший допис!"} />
      {opp && <p className="border-t border-line p-4 text-center"><Link href="/kabinet/stichka" className="link-underline font-bold">Уся стрічка</Link></p>}
    </>
  );
}

export default function FeedPage({ searchParams }: PageProps<"/kabinet/stichka">) {
  return (
    <AppPage title="Стрічка" action={<Link href="/kabinet/liudy" className="app-btn lg:hidden"><IconSearch className="size-4" /> Люди</Link>}>
      <Suspense fallback={<Loading />}><Content searchParams={searchParams} /></Suspense>
    </AppPage>
  );
}
