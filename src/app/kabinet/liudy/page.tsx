import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { searchPeople } from "@/server/community";
import { PersonRow } from "@/components/community/PersonRow";
import { inputCls } from "@/components/Field";
import { AppPage, Loading } from "@/components/AppPage";

export const metadata: Metadata = { title: "Знайти людину" };

async function Content({ searchParams }: Pick<PageProps<"/kabinet/liudy">, "searchParams">) {
  const u = await requireCommunityPage();
  const sp = await searchParams;
  const text = typeof sp.q === "string" ? sp.q.slice(0, 40) : "";
  const people = await searchPeople(u.id, text);
  return (
    <>
      <Form action="/kabinet/liudy" className="app-sec flex gap-2">
        <label className="min-w-0 flex-1"><span className="sr-only">Юзернейм</span><input name="q" type="search" defaultValue={text} placeholder="Юзернейм, хоча б 2 символи" autoCapitalize="none" className={inputCls} /></label>
        <button type="submit" className="app-btn app-btn-lime">Знайти</button>
      </Form>
      {text && (
        <ul className="divide-y divide-line border-t border-line" aria-label="Знайдені люди">
          {people.map((p) => <li key={p.username}><PersonRow p={p} /></li>)}
          {people.length === 0 && <li className="app-sec text-graphite">Нікого не знайшли. Пошук іде за початком юзернейма.</li>}
        </ul>
      )}
    </>
  );
}

export default function PeoplePage({ searchParams }: PageProps<"/kabinet/liudy">) {
  return (
    <AppPage title="Пошук людей">
      <Suspense fallback={<Loading className="h-32" />}><Content searchParams={searchParams} /></Suspense>
    </AppPage>
  );
}
