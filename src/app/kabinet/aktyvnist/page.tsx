import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getActivity } from "@/server/community";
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
      <ul className="space-y-3">
        {items.map((a) => (
          <li key={`${a.kind}-${a.person.username}-${a.postId}`}>
            <Link href={a.postId ? `/kabinet/stichka/${a.postId}` : `/kabinet/liudy/${a.person.username}`} className={`flex items-start gap-3 rounded-2xl border-2 border-ink p-4 hover:shadow-[4px_4px_0_#0A0A0A] ${a.fresh ? "bg-lime" : "bg-white"}`}>
              <Avatar src={a.person.avatar} initials={a.person.initials} size={44} className="bg-white" />
              <span className="min-w-0 flex-1">
                <span><b className="break-all">{a.person.username}</b> {VERB[a.kind]} <span className="text-sm text-graphite">· {timeAgo(a.at, now)}</span></span>
                {a.text && <span className="mt-1 line-clamp-2 block [overflow-wrap:anywhere]">{a.text}</span>}
              </span>
            </Link>
          </li>
        ))}
        {items.length === 0 && <li className="rounded-3xl border-2 border-dashed border-ink bg-white p-8 text-center text-lg">Тут з’являться вподобання, відповіді й підписники.</li>}
      </ul>
    </>
  );
}

export default function ActivityPage() {
  return (
    <div className="container-page max-w-3xl pt-8 md:pt-10">
      <h1 className="mb-6 text-[clamp(2.2rem,6vw,3.5rem)]">Активність</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white" />}><Content /></Suspense>
    </div>
  );
}
