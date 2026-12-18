import Link from "next/link";
import type { Direction } from "@/lib/schema";
import { BG } from "@/lib/colors";

export function DirectionStatus({ d, className = "" }: { d: Pick<Direction, "status" | "statusText">; className?: string }) {
  const soon = d.status === "soon";
  return (
    <span className={`tag-skew ${soon ? "border-2 border-dashed border-ink bg-white" : "bg-ink text-lime"} ${className}`}>
      <span>{d.statusText}</span>
    </span>
  );
}

export function DirectionTile({ d, count }: { d: Direction; count: number }) {
  const soon = d.status === "soon";
  return (
    <Link
      href={`/napriamy/${d.slug}`}
      className={`group relative flex min-h-44 flex-col overflow-hidden rounded-2xl border-2 border-ink p-5 transition-transform duration-200 hover:-rotate-1 hover:scale-[1.02] md:min-h-52 ${soon ? "bg-white" : BG[d.color]}`}
    >
      {soon && <span aria-hidden className={`stripes absolute inset-0 text-ink/[0.07]`} />}
      <span aria-hidden className="absolute -bottom-5 -right-1 font-display text-[6.5rem] font-black italic leading-none text-ink/10 transition-transform duration-300 group-hover:-translate-x-2">
        {String(d.number).padStart(2, "0")}
      </span>
      <span className="relative">
        <DirectionStatus d={d} />
      </span>
      <span className="relative mt-auto block pt-8 font-display text-[1.45rem] font-black italic leading-[1.02] md:text-2xl">{d.title}</span>
      <span className="relative mt-2 flex items-center justify-between gap-2 pr-1 text-sm font-semibold">
        <span>{d.short}</span>
        {count > 0 && <span className="shrink-0 rounded-full bg-ink px-2 py-0.5 text-xs text-white">{count}</span>}
      </span>
    </Link>
  );
}
