"use client";

import { useToday } from "@/lib/client-hooks";
import { buildIcs, googleCalendarUrl, type CalendarItem } from "@/lib/ics";
import { getStatus } from "@/lib/status";
import type { Opportunity } from "@/lib/schema";
import { IconCalendar } from "./icons";

/** Додає дедлайн у календар телефона (файл .ics) або в Google Календар. Працює без акаунта. */
export function CalendarButton({ o }: { o: CalendarItem & Pick<Opportunity, "manualStatus"> }) {
  const today = useToday();
  if (!today || !(o.deadline ?? o.eventDate)) return null;
  if (["closed", "running"].includes(getStatus(o, today))) return null;
  const page = window.location.origin + window.location.pathname;

  function download() {
    const ics = buildIcs(o, page, new Date());
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${o.slug}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <div className="mt-3">
      <button type="button" onClick={download} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border-2 border-ink bg-white px-4 py-2 text-left font-bold hover:bg-lime">
        {o.deadline ? "Дедлайн у календар" : "Додати в календар"} <IconCalendar className="size-5 shrink-0" />
      </button>
      <a href={googleCalendarUrl(o, page)!} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block py-1 text-sm font-semibold underline underline-offset-4">
        або в Google Календар<span className="sr-only"> (відкриється в новій вкладці)</span>
      </a>
    </div>
  );
}
