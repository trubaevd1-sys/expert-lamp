"use client";

import { useToday } from "@/lib/client-hooks";
import { getStatus, STATUS_LABEL, daysBetween, type StatusKey } from "@/lib/status";
import { formatDate, pluralDays } from "@/lib/format";
import type { Opportunity } from "@/lib/schema";

const STYLE: Record<StatusKey, string> = {
  open: "bg-lime text-ink",
  closing: "bg-ember text-ink",
  upcoming: "bg-flamingo text-ink",
  running: "bg-lime text-ink",
  soon: "bg-flamingo text-ink",
  ongoing: "bg-sky text-ink",
  waiting: "bg-paper text-ink border border-ink/30",
  closed: "bg-ink text-white",
  unknown: "bg-paper text-ink border border-ink/30",
};

type Props = {
  o: Pick<Opportunity, "opensAt" | "deadline" | "eventDate" | "endDate" | "manualStatus" | "manualStatusNote">;
  withDays?: boolean;
  className?: string;
};

export function StatusBadge({ o, withDays = true, className = "" }: Props) {
  const today = useToday();
  const s = getStatus(o, today);
  let label = s === "closed" && o.manualStatusNote && o.manualStatus === "closed" ? o.manualStatusNote : STATUS_LABEL[s];
  if (s === "unknown") label = o.deadline ? "Набір" : "Подія";
  if (s === "soon" && o.opensAt) label = `Відкриється ${formatDate(o.opensAt, false)}`;
  if (withDays && today && o.deadline && (s === "closing" || s === "open")) {
    const d = daysBetween(today, o.deadline);
    label = d === 0 ? "Дедлайн сьогодні" : `Ще ${pluralDays(d)}`;
  }
  return (
    <span className={`tag ${STYLE[s]} ${className}`} data-status={s}>
      {s === "closing" && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-ink" />}
      {label}
    </span>
  );
}
