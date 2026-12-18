"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { updateApplicationAction, untrackAction } from "../actions";
import { refreshMe } from "@/lib/client-hooks";
import { IconCalendar, IconPlus, IconTrash } from "@/components/icons";

type Item = {
  slug: string; title: string; status: string; note: string;
  checklist: { text: string; done: boolean }[]; when: string; statusLabel: string; sourceUrl: string;
};

export function Tracker({ items: initial, statuses }: { items: Item[]; statuses: Record<string, string> }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<string>("all");
  const [, start] = useTransition();

  function patch(slug: string, p: Partial<Item>, server: Parameters<typeof updateApplicationAction>[1]) {
    setItems((xs) => xs.map((x) => (x.slug === slug ? { ...x, ...p } : x)));
    start(() => updateApplicationAction(slug, server).then(() => {}));
  }

  const shown = filter === "all" ? items : items.filter((x) => x.status === filter);

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-ink bg-white p-8 text-center">
        <p className="text-lg font-bold">Трекер порожній</p>
        <p className="mt-2 text-graphite">Відкрий будь-яку можливість і натисни «Додати в трекер».</p>
        <Link href="/mozhlyvosti" className="btn-primary mt-6">До каталогу</Link>
      </div>
    );
  }

  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <div role="group" aria-label="Фільтр за статусом" className="flex w-max gap-2 pb-1">
          {[["all", "Усі"], ...Object.entries(statuses)].map(([k, v]) => {
            const n = k === "all" ? items.length : items.filter((x) => x.status === k).length;
            return (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
                className={`min-h-10 whitespace-nowrap rounded-full border-2 border-ink px-3 text-sm font-bold ${filter === k ? "bg-ink text-white" : "bg-white hover:bg-lime"}`}>
                {v} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-6 grid gap-5 lg:grid-cols-2">
        {shown.map((it) => {
          const done = it.checklist.filter((c) => c.done).length;
          return (
            <li key={it.slug} className="flex flex-col rounded-3xl border-2 border-ink bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/mozhlyvosti/${it.slug}`} className="link-underline font-display text-xl font-black italic">{it.title}</Link>
                  <p className="mt-1 flex items-center gap-1 text-sm text-graphite"><IconCalendar className="size-4" /> {it.when} · {it.statusLabel}</p>
                </div>
                <button type="button" aria-label={`Прибрати «${it.title}» з трекера`}
                  onClick={() => { if (confirm("Прибрати з трекера? Нотатки й чекліст зникнуть.")) { setItems((xs) => xs.filter((x) => x.slug !== it.slug)); start(() => untrackAction(it.slug).then(refreshMe)); } }}
                  className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink hover:bg-flamingo">
                  <IconTrash className="size-4" />
                </button>
              </div>

              <label className="mt-4 block text-sm font-bold" htmlFor={`st-${it.slug}`}>Статус</label>
              <select id={`st-${it.slug}`} value={it.status}
                onChange={(e) => patch(it.slug, { status: e.target.value }, { status: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border-2 border-ink bg-paper px-3 font-bold">
                {Object.entries(statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>

              <fieldset className="mt-4">
                <legend className="text-sm font-bold">Чекліст · {done}/{it.checklist.length}</legend>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper" aria-hidden>
                  <div className="h-full bg-lime transition-[width]" style={{ width: `${it.checklist.length ? (done / it.checklist.length) * 100 : 0}%` }} />
                </div>
                <ul className="mt-3 space-y-1.5">
                  {it.checklist.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <input id={`c-${it.slug}-${i}`} type="checkbox" checked={c.done} className="mt-1 size-5 shrink-0 accent-ink"
                        onChange={() => {
                          const checklist = it.checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x));
                          patch(it.slug, { checklist }, { checklist });
                        }} />
                      <label htmlFor={`c-${it.slug}-${i}`} className={`flex-1 ${c.done ? "text-graphite line-through" : ""}`}>{c.text}</label>
                      <button type="button" aria-label={`Видалити пункт «${c.text}»`} className="text-graphite hover:text-ink"
                        onClick={() => { const checklist = it.checklist.filter((_, j) => j !== i); patch(it.slug, { checklist }, { checklist }); }}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <form className="mt-2 flex gap-2" onSubmit={(e) => {
                  e.preventDefault();
                  const input = e.currentTarget.elements.namedItem("t") as HTMLInputElement;
                  const text = input.value.trim();
                  if (!text || it.checklist.length >= 20) return;
                  const checklist = [...it.checklist, { text: text.slice(0, 160), done: false }];
                  patch(it.slug, { checklist }, { checklist });
                  input.value = "";
                }}>
                  <input name="t" maxLength={160} placeholder="Свій пункт…" aria-label="Новий пункт чекліста" className="min-h-10 min-w-0 flex-1 rounded-xl border-2 border-ink/30 px-3 text-sm focus:border-ink" />
                  <button type="submit" aria-label="Додати пункт" className="grid size-10 place-items-center rounded-xl border-2 border-ink bg-lime"><IconPlus className="size-4" /></button>
                </form>
              </fieldset>

              <label className="mt-4 block text-sm font-bold" htmlFor={`n-${it.slug}`}>Нотатки</label>
              <textarea id={`n-${it.slug}`} defaultValue={it.note} maxLength={1000} rows={2}
                placeholder="Наприклад: попросити рекомендаційний лист у класної керівниці"
                onBlur={(e) => { if (e.target.value !== it.note) patch(it.slug, { note: e.target.value }, { note: e.target.value }); }}
                className="mt-1 w-full rounded-xl border-2 border-ink/30 px-3 py-2 text-sm focus:border-ink" />
              <a href={it.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline mt-3 self-start text-sm font-semibold">Офіційне джерело ↗</a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
