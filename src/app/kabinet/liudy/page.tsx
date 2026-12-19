import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { searchPeople } from "@/server/community";
import { PersonRow } from "@/components/community/PersonRow";
import { inputCls } from "@/components/Field";

export const metadata: Metadata = { title: "Знайти людину" };

async function Content({ searchParams }: Pick<PageProps<"/kabinet/liudy">, "searchParams">) {
  const u = await requireCommunityPage();
  const sp = await searchParams;
  const text = typeof sp.q === "string" ? sp.q.slice(0, 40) : "";
  const people = await searchPeople(u.id, text);
  return (
    <>
      <Form action="/kabinet/liudy" className="flex gap-2">
        <label className="min-w-0 flex-1"><span className="sr-only">Юзернейм</span><input name="q" type="search" defaultValue={text} placeholder="Юзернейм, хоча б 2 символи" autoCapitalize="none" className={inputCls} /></label>
        <button type="submit" className="min-h-12 rounded-full border-2 border-ink bg-lime px-5 font-bold">Знайти</button>
      </Form>
      {text && (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Знайдені люди">
          {people.map((p) => <li key={p.username}><PersonRow p={p} /></li>)}
          {people.length === 0 && <li className="text-graphite">Нікого не знайшли. Пошук іде за початком юзернейма.</li>}
        </ul>
      )}
    </>
  );
}

export default function PeoplePage({ searchParams }: PageProps<"/kabinet/liudy">) {
  return (
    <div className="container-page max-w-3xl pt-8 md:pt-10">
      <h1 className="mb-6 text-[clamp(2.2rem,6vw,3.5rem)]">Знайти людину</h1>
      <Suspense fallback={<div className="h-32 animate-pulse rounded-3xl bg-white" />}><Content searchParams={searchParams} /></Suspense>
    </div>
  );
}
