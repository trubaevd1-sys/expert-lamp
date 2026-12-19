import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import type { Person } from "@/lib/community";

export function PersonRow({ p }: { p: Person }) {
  return (
    <Link href={`/kabinet/liudy/${p.username}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-paper md:px-7">
      <Avatar src={p.avatar} initials={p.initials} size={48} />
      <span className="min-w-0"><b className="block break-all">{p.username}</b><span className="text-sm text-graphite">{p.name}</span></span>
    </Link>
  );
}
