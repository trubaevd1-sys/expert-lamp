import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import type { Person } from "@/lib/community";

export function PersonRow({ p }: { p: Person }) {
  return (
    <Link href={`/kabinet/liudy/${p.username}`} className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-white p-3 hover:bg-lime">
      <Avatar src={p.avatar} initials={p.initials} size={44} />
      <span className="min-w-0"><b className="block break-all">@{p.username}</b><span className="text-sm">{p.name}</span></span>
    </Link>
  );
}
