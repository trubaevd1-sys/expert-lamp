import type { Metadata } from "next";
import { Suspense } from "react";
import { getDirections, getOpportunities } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { Catalog } from "@/components/Catalog";
import { PageHead } from "@/components/PageHead";
import { OpportunityCard } from "@/components/OpportunityCard";

export const metadata: Metadata = {
  title: "Можливості",
  description: "Каталог перевірених можливостей для молоді: курси, робота, гранти, хакатони, волонтерство. Пошук і фільтри за напрямом, віком, форматом і дедлайном.",
  alternates: { canonical: "/mozhlyvosti" },
};

export default async function OpportunitiesPage() {
  const opps = await getOpportunities();
  const directions = getDirections()
    .map((d) => ({ slug: d.slug, title: d.title, count: opps.filter((o) => o.directions.includes(d.slug)).length }))
    .filter((d) => d.count > 0);
  const items = opps.map((o) => ({
    ...toCard(o),
    searchText: [o.title, o.summary, o.organizer ?? "", ...o.audience, ...o.about]
      .join(" ")
      .toLocaleLowerCase("uk")
      .replace(/[’'ʼ`]/g, ""),
  }));

  return (
    <>
      <PageHead
        title={<>Знайди свою <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>можливість</span></>}
        lead={<p>Кожну можливість ми звірили з офіційним джерелом. Прострочені автоматично йдуть у кінець списку зі статусом «Завершено».</p>}
      />
      <div className="container-page py-12 md:py-16">
        <Suspense
          fallback={
            <ul className="grid gap-5 md:grid-cols-2 lg:ml-[21.5rem]">
              {items.map((o) => (
                <li key={o.slug}><OpportunityCard o={o} /></li>
              ))}
            </ul>
          }
        >
          <Catalog items={items} directions={directions} />
        </Suspense>
      </div>
    </>
  );
}
