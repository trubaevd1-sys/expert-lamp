import Link from "next/link";
import type { Opportunity } from "@/lib/schema";
import { KINDS, FORMATS } from "@/lib/schema";
import { formatAge, formatDate } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";
import { SaveButton } from "./SaveButton";
import { IconCalendar, IconPin, IconUser } from "./icons";
import { BG, type BrandColor } from "@/lib/colors";

export type CardData = Pick<
  Opportunity,
  | "slug" | "title" | "summary" | "kind" | "format" | "location" | "regions" | "ageMin" | "ageMax" | "ageNote"
  | "opensAt" | "deadline" | "eventDate" | "endDate" | "eventDateText" | "manualStatus" | "manualStatusNote" | "directions"
> & { color: BrandColor };

export function OpportunityCard({ o, headingLevel = 3 }: { o: CardData; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const when = o.deadline ? `до ${formatDate(o.deadline)}` : o.eventDateText ?? (o.eventDate ? formatDate(o.eventDate) : "Без дедлайну");
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border-2 border-ink bg-white p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--color-ink)] focus-within:shadow-[6px_6px_0_var(--color-ink)] md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`tag-skew ${BG[o.color]}`}><span>{KINDS[o.kind]}</span></span>
          <StatusBadge o={o} />
        </div>
        <SaveButton slug={o.slug} title={o.title} />
      </div>

      <H className="mt-4 text-2xl leading-[1.02] md:text-[1.65rem]">
        <Link href={`/mozhlyvosti/${o.slug}`} className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none">
          {o.title}
        </Link>
      </H>
      <p className="mt-3 text-[0.98rem] text-graphite">{o.summary}</p>

      <dl className="mt-auto grid gap-1.5 pt-5 text-sm font-semibold">
        <div className="flex items-center gap-2">
          <dt className="sr-only">Дедлайн</dt>
          <IconCalendar className="size-4 shrink-0" />
          <dd>{when}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Вік</dt>
          <IconUser className="size-4 shrink-0" />
          <dd>{formatAge(o)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Формат</dt>
          <IconPin className="size-4 shrink-0" />
          <dd>{FORMATS[o.format]}{o.location && o.format !== "online" ? ` · ${o.location.split(/[,(+]/)[0].trim()}` : ""}</dd>
        </div>
      </dl>
    </article>
  );
}
