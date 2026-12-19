import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { peopleWithSkill, searchPeople } from "@/server/community";
import { PersonRow } from "@/components/community/PersonRow";
import { inputCls } from "@/components/Field";
import { AppPage, Loading } from "@/components/AppPage";
import { SKILLS, type Skill } from "@/lib/community";

export const metadata: Metadata = { title: "Знайти людину" };

async function Content({ searchParams }: Pick<PageProps<"/kabinet/liudy">, "searchParams">) {
  const u = await requireCommunityPage();
  const sp = await searchParams;
  const text = typeof sp.q === "string" ? sp.q.slice(0, 40) : "";
  const skill = typeof sp.vmiie === "string" && Object.hasOwn(SKILLS, sp.vmiie) ? (sp.vmiie as Skill) : undefined;
  const people = skill ? await peopleWithSkill(u.id, skill) : await searchPeople(u.id, text);
  return (
    <>
      <Form action="/kabinet/liudy" className="app-sec flex gap-2">
        <label className="min-w-0 flex-1"><span className="sr-only">Юзернейм</span><input name="q" type="search" defaultValue={text} placeholder="Юзернейм" autoCapitalize="none" className={inputCls} /></label>
        <button type="submit" className="app-btn app-btn-lime">Знайти</button>
      </Form>
      <nav aria-label="Пошук за навичкою" className="border-t border-line px-5 py-4 md:px-7">
        <p className="mb-2.5 text-sm font-semibold text-graphite">Або обери, хто потрібен у команду</p>
        <ul className="flex flex-wrap gap-1.5">
          {Object.entries(SKILLS).map(([k, label]) => (
            <li key={k}><Link href={`/kabinet/liudy?vmiie=${k}`} aria-current={skill === k ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm ${skill === k ? "border-lime bg-lime font-bold" : "border-edge font-medium hover:bg-paper"}`}>{label}</Link></li>
          ))}
        </ul>
      </nav>
      {(text || skill) && (
        <ul className="divide-y divide-line border-t border-line" aria-label="Знайдені люди">
          {people.map((p) => <li key={p.username}><PersonRow p={p} /></li>)}
          {people.length === 0 && <li className="app-sec text-graphite">{skill ? "Поки нікого. Тут лише ті, хто позначив навичку й кому ти можеш написати." : "Нікого не знайшли. Введи хоча б 2 перші символи юзернейма."}</li>}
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
