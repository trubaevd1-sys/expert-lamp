"use client";

import { useToday } from "@/lib/client-hooks";
import { getStatus, sortForCatalog } from "@/lib/status";
import { OpportunityCard, type CardData } from "./OpportunityCard";

/** Найближчі дедлайни: тільки активні, рахується в браузері від сьогоднішньої дати. */
export function Deadlines({ items, limit = 3 }: { items: CardData[]; limit?: number }) {
  const today = useToday();
  const active = sortForCatalog(items, today).filter((o) => {
    const s = getStatus(o, today);
    return o.deadline && (s === "open" || s === "closing" || s === "unknown") && o.manualStatus !== "closed";
  });
  const shown = active.slice(0, limit);
  if (today && shown.length === 0) {
    return <p className="rounded-2xl border-2 border-dashed border-ink p-6">Зараз немає відкритих дедлайнів. Загляни в каталог — там є можливості без дедлайну.</p>;
  }
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {shown.map((o) => (
        <li key={o.slug}>
          <OpportunityCard o={o} />
        </li>
      ))}
    </ul>
  );
}
