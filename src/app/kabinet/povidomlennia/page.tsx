import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { listDialogs } from "@/server/community";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/community";

export const metadata: Metadata = { title: "Повідомлення" };

async function Content() {
  const u = await requireCommunityPage();
  const dialogs = await listDialogs(u.id);
  const now = new Date().toISOString();
  return (
    <ul className="space-y-3">
      {dialogs.map((d) => (
        <li key={d.person.username}>
          <Link href={`/kabinet/povidomlennia/${d.person.username}`} className={`flex items-center gap-3 rounded-2xl border-2 border-ink p-4 hover:shadow-[4px_4px_0_#0A0A0A] ${d.unread ? "bg-lime" : "bg-white"}`}>
            <Avatar src={d.person.avatar} initials={d.person.initials} size={52} className="bg-white" />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2"><b className="break-all">{d.person.username}</b><span className="text-sm text-graphite">{timeAgo(d.at, now)}</span>{d.request && <span className="tag bg-ember">Запит</span>}</span>
              <span className={`block truncate ${d.unread ? "font-bold" : ""}`}>{d.lastMine && "Ти: "}{d.last}</span>
            </span>
            {d.unread && <span className="sr-only">Нове</span>}
          </Link>
        </li>
      ))}
      {dialogs.length === 0 && (
        <li className="rounded-3xl border-2 border-dashed border-ink bg-white p-8 text-center">
          <p className="text-lg font-bold">Розмов ще немає</p>
          <p className="mt-2 text-graphite">Відкрий профіль людини й натисни «Написати».</p>
          <Link href="/kabinet/liudy" className="btn-primary mt-5">Знайти людину</Link>
        </li>
      )}
    </ul>
  );
}

export default function MessagesPage() {
  return (
    <div className="container-page max-w-3xl pt-8 md:pt-10">
      <h1 className="mb-6 text-[clamp(2.2rem,6vw,3.5rem)]">Повідомлення</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white" />}><Content /></Suspense>
    </div>
  );
}
