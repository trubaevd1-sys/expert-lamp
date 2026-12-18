"use client";

import Link from "next/link";
import { clearSaved, useHydrated, useSaved, useToday } from "@/lib/client-hooks";
import { sortForCatalog } from "@/lib/status";
import { OpportunityCard, type CardData } from "./OpportunityCard";
import { IconArrow, IconBookmark } from "./icons";

export function SavedList({ items }: { items: CardData[] }) {
  const saved = useSaved();
  const hydrated = useHydrated();
  const today = useToday();

  if (!hydrated) {
    return <p className="py-10 text-graphite">Завантажуємо збережене…</p>;
  }

  const list = sortForCatalog(items.filter((o) => saved.includes(o.slug)), today);
  const missing = saved.filter((s) => !items.some((o) => o.slug === s)).length;

  if (list.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <span className="mx-auto grid size-20 -rotate-6 place-items-center rounded-2xl border-2 border-ink bg-lime shadow-[5px_5px_0_var(--color-ink)]">
          <IconBookmark className="size-9" />
        </span>
        <h2 className="mt-8 text-3xl md:text-4xl">Тут поки порожньо</h2>
        <p className="mt-3 text-lg text-graphite">
          Натисни на закладку на картці можливості — і вона з’явиться тут. Без реєстрації: зберігаємо лише в цьому браузері.
        </p>
        <Link href="/mozhlyvosti" className="btn-primary mt-8">
          Знайти можливість <IconArrow className="size-5" />
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p aria-live="polite" className="font-semibold">
          Збережено: <span className="font-display text-xl font-black italic">{list.length}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Прибрати все зі збереженого?")) clearSaved();
          }}
          className="btn-ghost"
        >
          Очистити все
        </button>
      </div>
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((o) => (
          <li key={o.slug}><OpportunityCard o={o} /></li>
        ))}
      </ul>
      {missing > 0 && (
        <p className="mt-6 text-sm text-graphite">
          {missing === 1 ? "Одна збережена можливість" : `${missing} збережені можливості`} більше не публікуються на сайті.
        </p>
      )}
    </div>
  );
}
