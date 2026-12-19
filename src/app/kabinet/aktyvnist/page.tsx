import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getActivity } from "@/server/community";
import { AppPage, Empty, Loading } from "@/components/AppPage";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/community";
import { MarkSeen } from "./MarkSeen";

export const metadata: Metadata = { title: "Активність" };
const VERB = { like: "вподобав(-ла) твій допис", reply: "відповів(-ла) тобі", follow: "підписався(-лася) на тебе" };

async function Content() {
  const u = await requireCommunityPage();
  const items = await getActivity(u.id);
  const now = new Date().toISOString();
  return (
    <>
      <MarkSeen />
      <ul className="divide-y divide-line">
        {items.map((a) => (
          <li key={`${a.kind}-${a.person.username}-${a.postId}`}>
            <Link href={a.postId ? `/kabinet/stichka/${a.postId}` : `/kabinet/liudy/${a.person.username}`} className={`flex items-start gap-3 px-5 py-4 hover:bg-paper md:px-7 ${a.fresh ? "bg-lime/25" : ""}`}>
              <Avatar src={a.person.avatar} initials={a.person.initials} size={44} />
              <span className="min-w-0 flex-1">
                <span><b className="break-all">{a.person.username}</b> {VERB[a.kind]} <span className="text-sm text-graphite">· {timeAgo(a.at, now)}</span></span>
                {a.text && <span className="mt-1 line-clamp-2 block [overflow-wrap:anywhere]">{a.text}</span>}
              </span>
            </Link>
          </li>
        ))}
        {items.length === 0 && <li><Empty title="Поки порожньо" text="Тут з’являться вподобання, відповіді й підписники." /></li>}
      </ul>
    </>
  );
}

export default function ActivityPage() {
  return (
    <AppPage title="Активність">
      <Suspense fallback={<Loading className="h-64" />}><Content /></Suspense>
    </AppPage>
  );
}
