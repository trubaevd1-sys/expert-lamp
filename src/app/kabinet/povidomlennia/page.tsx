import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { listDialogs } from "@/server/community";
import { AppPage, Empty, Loading } from "@/components/AppPage";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/community";

export const metadata: Metadata = { title: "Повідомлення" };

async function Content() {
  const u = await requireCommunityPage();
  const dialogs = await listDialogs(u.id);
  const now = new Date().toISOString();
  return (
    <ul className="divide-y divide-line">
      {dialogs.map((d) => (
        <li key={d.person.username}>
          <Link href={`/kabinet/povidomlennia/${d.person.username}`} className={`flex items-center gap-3 px-5 py-4 hover:bg-paper md:px-7 ${d.unread ? "bg-ink/5 shadow-[inset_4px_0_0_var(--color-lime)]" : ""}`}>
            <Avatar src={d.person.avatar} initials={d.person.initials} size={52} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2"><b className="break-all">{d.person.username}</b><span className="text-sm text-graphite">{timeAgo(d.at, now)}</span>{d.request && <span className="tag bg-ember">Запит</span>}</span>
              <span className={`block truncate ${d.unread ? "font-bold" : "text-graphite"}`}>{d.lastMine && "Ти: "}{d.last}</span>
            </span>
            {d.unread && <span className="size-3 shrink-0 rounded-full bg-ember"><span className="sr-only">Нове</span></span>}
          </Link>
        </li>
      ))}
      {dialogs.length === 0 && (
        <li><Empty title="Розмов ще немає" text="Відкрий профіль людини й натисни «Написати»."><Link href="/kabinet/liudy" className="app-btn app-btn-lime">Знайти людину</Link></Empty></li>
      )}
    </ul>
  );
}

export default function MessagesPage() {
  return (
    <AppPage title="Повідомлення">
      <Suspense fallback={<Loading className="h-64" />}><Content /></Suspense>
    </AppPage>
  );
}
