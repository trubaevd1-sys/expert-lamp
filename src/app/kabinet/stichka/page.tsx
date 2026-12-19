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
  const filter: FeedFilter = opp ? { kind: "opp", slug: opp.slug } : sp.v === "pidpysky" ? { kind: "following" } : sp.v === "komandy" ? { kind: "team", fit: sp.dlia === "mene" } : { kind: "all" };
  const feed = await getFeed(u.id, filter);
  const fit = filter.kind === "team" && filter.fit;
  const chip = (on: boolean) => `inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm ${on ? "border-lime bg-lime font-bold" : "border-edge font-medium hover:bg-paper"}`;
  return (
    <>
      {!opp && <LineTabs label="Яку стрічку показати" active={filter.kind === "following" ? "/kabinet/stichka?v=pidpysky" : filter.kind === "team" ? "/kabinet/stichka?v=komandy" : "/kabinet/stichka"} tabs={[["/kabinet/stichka", "Для всіх"], ["/kabinet/stichka?v=komandy", "Команди"], ["/kabinet/stichka?v=pidpysky", "Підписки"]]} />}
      {filter.kind === "team" && (
        <nav aria-label="Які команди показати" className="flex flex-wrap gap-1.5 border-b border-line px-5 py-3 md:px-7">
          <Link href="/kabinet/stichka?v=komandy" aria-current={fit ? undefined : "page"} className={chip(!fit)}>Усі</Link>
          {u.skills.length > 0
            ? <Link href="/kabinet/stichka?v=komandy&dlia=mene" aria-current={fit ? "page" : undefined} className={chip(Boolean(fit))}>Потрібні мої навички</Link>
            : <Link href="/kabinet/profil#vmiiu" className={chip(false)}>Познач, що вмієш</Link>}
        </nav>
      )}
      <Composer key={opp?.slug ?? filter.kind} forTeam={filter.kind === "team"} opp={opp && { slug: opp.slug, title: opp.title }} placeholder={opp ? "Шукаєш команду? Маєш питання?" : filter.kind === "team" ? "Кого шукаєш і для якого проєкту?" : "Що нового?"} />
      <Feed key={JSON.stringify(filter)} posts={feed.posts} next={feed.next} filter={filter} now={new Date().toISOString()}
        empty={fit ? "Зараз нікому не потрібні саме твої навички. Заглянь пізніше або розкажи про себе в дописі." : filter.kind === "team" ? "Поки ніхто не шукає команду. Розкажи про свій проєкт!" : filter.kind === "following" ? "Тут будуть дописи людей, на яких ти підпишешся." : opp ? "Про цю можливість ще не писали. Почни розмову!" : "Поки тихо. Напиши перший допис!"} />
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
