import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCommunityPage } from "@/server/page-guards";
import { getActivity, type Activity } from "@/server/community";
import { AppPage, Empty, Loading } from "@/components/AppPage";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/community";
import { MarkSeen } from "./MarkSeen";

export const metadata: Metadata = { title: "Активність" };
const VERB = { like: "подобається твій допис", reply: "відповідає тобі", mention: "згадує тебе", follow: "тепер читає тебе" };

/** Вподобання одного допису — один рядок, щоб вони не витісняли відповіді. */
function group(items: Activity[]) {
  const likes = new Map<string, Activity["person"][]>();
  return items.flatMap((a) => {
    const key = `${a.postId}-${a.fresh}`;
    const same = a.kind === "like" ? likes.get(key) : undefined;
    if (same) { same.push(a.person); return []; }
    const others: Activity["person"][] = [];
    if (a.kind === "like") likes.set(key, others);
    return [{ ...a, others }];
  });
}

async function Content() {
  const u = await requireCommunityPage();
  const items = await getActivity(u.id);
  const now = new Date().toISOString();
  return (
    <>
      <MarkSeen />
      <ul className="divide-y divide-line">
        {group(items).map(({ others, ...a }) => (
          <li key={`${a.kind}-${a.person.username}-${a.postId}`}>
            <Link href={a.postId ? `/kabinet/stichka/${a.postId}` : `/kabinet/liudy/${a.person.username}`} className={`flex items-start gap-3 px-5 py-4 hover:bg-paper md:px-7 ${a.fresh ? "bg-ink/5 shadow-[inset_4px_0_0_var(--color-lime)]" : ""}`}>
              {others.length === 0 ? <Avatar src={a.person.avatar} initials={a.person.initials} size={44} /> : (
                <span className="relative size-11 shrink-0">
                  <Avatar src={others[0].avatar} initials={others[0].initials} size={30} className="absolute right-0 top-0" />
                  <span className="absolute bottom-0 left-0 grid rounded-full ring-2 ring-white"><Avatar src={a.person.avatar} initials={a.person.initials} size={30} /></span>
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span><b className="break-all">{a.person.username}</b> {others.length === 1 ? <>і <b className="break-all">{others[0].username}</b> </> : others.length > 1 && <>та ще <b>{others.length}</b> </>}{VERB[a.kind]} <span className="text-sm text-graphite">· {timeAgo(a.at, now)}</span></span>
                {a.text && <span className={`mt-1 line-clamp-2 [overflow-wrap:anywhere] ${a.kind === "like" ? "text-graphite" : ""}`}>{a.text}</span>}
              </span>
            </Link>
          </li>
        ))}
        {items.length === 0 && <li><Empty title="Поки порожньо" text="Тут з’являться вподобання, відповіді, згадки й підписники." /></li>}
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
