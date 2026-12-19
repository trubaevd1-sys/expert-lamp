import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { listBlocked } from "@/server/community";
import { GUARDIAN_AGE, ageOn } from "@/lib/age";
import { todayKyiv } from "@/lib/status";
import { PersonRow } from "@/components/community/PersonRow";
import { JoinForm } from "./JoinForm";
import { CommunitySettings } from "./CommunitySettings";

export const metadata: Metadata = { title: "Спільнота" };

async function Content() {
  const u = await requireUserPage();
  if (!u.username) {
    const young = !u.birthDate || ageOn(u.birthDate, todayKyiv(new Date())) < GUARDIAN_AGE;
    return (
      <>
        <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Обери <span className="mark">юзернейм</span></h1>
        <p className="mt-4 text-lg">У спільноті можна писати дописи, шукати команду, підписуватися на людей і листуватися.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-ink bg-white p-4"><p className="font-bold">Учасники побачать</p><p className="mt-1">Юзернейм, ім’я, фото, «Про себе», інтереси, дописи й кількість підписників.</p></div>
          <div className="rounded-2xl border-2 border-ink bg-white p-4"><p className="font-bold">Ніхто з них не побачить</p><p className="mt-1">Прізвище, вік, дату народження, стать, область, пошту й телефон.</p></div>
        </div>
        <JoinForm young={young} />
      </>
    );
  }
  const blocked = await listBlocked(u.id);
  return (
    <>
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Юзернейм і приватність</h1>
      <p className="mt-3"><Link href={`/kabinet/liudy/${u.username}`} className="link-underline font-bold">Як мене бачать інші</Link></p>
      <CommunitySettings username={u.username} policy={u.dmPolicy}>
        {blocked.length > 0 && (
          <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-6">
            <h2 className="text-2xl">Заблоковані</h2>
            <p className="mt-1 text-graphite">Щоб розблокувати, відкрий профіль.</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">{blocked.map((p) => <li key={p.username}><PersonRow p={p} /></li>)}</ul>
          </section>
        )}
      </CommunitySettings>
    </>
  );
}

export default function CommunityPage() {
  return (
    <div className="container-page max-w-3xl pt-8 md:pt-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}><Content /></Suspense>
    </div>
  );
}
