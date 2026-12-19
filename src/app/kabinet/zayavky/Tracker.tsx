"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { updateApplicationAction, untrackAction } from "../actions";
import { refreshMe } from "@/lib/client-hooks";
import { pluralDays } from "@/lib/format";
import { IconArrow, IconPlus, IconTrash } from "@/components/icons";

type Item = {
  slug: string; title: string; status: string; note: string;
  checklist: { text: string; done: boolean }[]; when: string; left: number | null; sourceUrl: string; similar: string;
};

/* Шість статусів людина бачить як три вкладки й чотири кроки на смужці */
const TABS = [
  { key: "work", label: "У роботі", has: ["planned", "preparing"], empty: "Зараз нічого не готуєш. Знайди щось цікаве в каталозі." },
  { key: "sent", label: "Подано", has: ["submitted", "waiting"], empty: "Тут будуть подані заявки, які чекають відповіді." },
  { key: "done", label: "Результат", has: ["accepted", "rejected"], empty: "Тут збереться все, що завершилося." },
];
const tabOf = (status: string) => TABS.find((t) => t.has.includes(status))!.key;
const STEP: Record<string, number> = { planned: 1, preparing: 2, submitted: 3, waiting: 3, accepted: 4, rejected: 4 };
const RESULT = [["accepted", "Ура, взяли!"], ["rejected", "Не цього разу"]];
const NEXT: Record<string, string[][]> = { planned: [["preparing", "Починаю готувати"]], preparing: [["submitted", "Подано!"]], submitted: RESULT, waiting: RESULT };

function Left({ days }: { days: number }) {
  const [cls, text] = days < 0 ? ["bg-paper text-graphite", "Дедлайн минув"] : days === 0 ? ["bg-flamingo", "Сьогодні"] : [days <= 7 ? "bg-ember" : "bg-paper", pluralDays(days)];
  return <span className={`tag shrink-0 ${cls}`}>{days > 0 && <span className="sr-only">Лишилось </span>}{text}</span>;
}

export function Tracker({ items: initial, statuses }: { items: Item[]; statuses: Record<string, string> }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState(() => TABS.find((t) => initial.some((x) => t.has.includes(x.status)))?.key ?? "work");
  const [failed, setFailed] = useState(false);
  const [, start] = useTransition();

  function patch(slug: string, p: Partial<Pick<Item, "status" | "note" | "checklist">>) {
    setItems((xs) => xs.map((x) => (x.slug === slug ? { ...x, ...p } : x)));
    if (p.status) setTab(tabOf(p.status)); // картка переїхала — переходимо за нею
    start(async () => { const r = await updateApplicationAction(slug, p).catch(() => ({ ok: false })); setFailed(!r.ok); });
  }

  if (items.length === 0) {
    return (
      <div className="surface px-6 py-14 text-center">
        <p className="font-display text-xl font-black italic">Трекер порожній</p>
        <p className="mt-2 text-graphite">Відкрий будь-яку можливість і натисни «Додати в трекер».</p>
        <Link href="/mozhlyvosti" className="app-btn app-btn-lime mt-6">До каталогу</Link>
      </div>
    );
  }

  const active = TABS.find((t) => t.key === tab)!;
  const shown = items.filter((x) => active.has.includes(x.status));
  return (
    <>
      <div role="group" aria-label="Які заявки показати" className="grid max-w-xl grid-cols-3 gap-1 rounded-2xl border border-line bg-white p-1">
        {TABS.map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}
            className={`min-h-11 rounded-xl px-1 text-[0.95rem] ${tab === t.key ? "bg-ink font-bold text-white" : "font-medium hover:bg-paper"}`}>
            {t.label} <span className={tab === t.key ? "" : "text-graphite"}>{items.filter((x) => t.has.includes(x.status)).length}</span>
          </button>
        ))}
      </div>
      <p role="status" className="font-semibold text-danger">{failed && <span className="mt-3 block">Не збереглося. Перевір інтернет і спробуй ще раз.</span>}</p>

      {shown.length === 0 && <p className="px-6 py-14 text-center text-lg text-graphite">{active.empty}</p>}
      <ul className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {shown.map((it) => {
          const done = it.checklist.filter((c) => c.done).length;
          const todo = tab === "work" ? it.checklist.findIndex((c) => !c.done) : -1;
          const tick = (i: number) => patch(it.slug, { checklist: it.checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) });
          return (
            <li key={it.slug} data-app={it.slug} className="rounded-3xl border border-line bg-white">
              <div className="p-5 md:p-6">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/mozhlyvosti/${it.slug}`} className="min-w-0 font-display text-xl font-black italic leading-tight underline-offset-4 [overflow-wrap:anywhere] hover:underline">{it.title}</Link>
                  {tab === "work" && it.left !== null && <Left days={it.left} />}
                </div>
                <p className="mt-1.5 text-sm text-graphite">{it.when}</p>

                <div role="img" aria-label={`Крок ${STEP[it.status]} з 4: ${statuses[it.status]}`} className="mt-4 grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 -skew-x-[16deg] rounded-sm ${n <= STEP[it.status] ? (it.status === "rejected" && n === 4 ? "bg-edge" : "bg-lime") : "bg-paper"}`} />)}
                </div>
                <p className="mt-2 text-sm font-semibold" aria-hidden>{statuses[it.status]}</p>

                {todo >= 0 && (
                  <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-paper p-3.5">
                    <input type="checkbox" checked={false} onChange={() => tick(todo)} className="mt-1 size-5 shrink-0 accent-ink" />
                    <span className="min-w-0"><span className="block text-sm text-graphite">Далі · {done + 1} з {it.checklist.length}</span><span className="font-semibold [overflow-wrap:anywhere]">{it.checklist[todo].text}</span></span>
                  </label>
                )}
                {it.status === "accepted" && <Link href={`/kabinet/stichka?m=${it.slug}`} className="group mt-4 flex items-center gap-3 rounded-2xl bg-lime p-4"><span className="min-w-0 flex-1"><b className="block text-lg leading-tight">Вітаємо!</b>Розкажи в стрічці, як це вдалося: комусь це допоможе</span><IconArrow className="size-5 shrink-0 transition-transform group-hover:translate-x-1" /></Link>}
                {it.status === "rejected" && <Link href={it.similar} className="group mt-4 flex items-center gap-3 rounded-2xl bg-paper p-4"><span className="min-w-0 flex-1"><b className="block text-lg leading-tight">Так буває</b>Досвід лишився з тобою. Подивись схожі можливості</span><IconArrow className="size-5 shrink-0 transition-transform group-hover:translate-x-1" /></Link>}
                {NEXT[it.status] && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {NEXT[it.status].map(([status, label], n) => <button key={status} type="button" onClick={() => patch(it.slug, { status })} className={`app-btn ${n === 0 ? "app-btn-lime" : ""}`}>{label}</button>)}
                  </div>
                )}
              </div>

              <details className="group border-t border-line">
                <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2 px-5 font-semibold hover:bg-paper md:px-6 [&::-webkit-details-marker]:hidden">
                  Чекліст і нотатки <span className="text-graphite">{done}/{it.checklist.length}</span><IconArrow className="ml-auto size-4 rotate-90 transition-transform group-open:-rotate-90" />
                </summary>
                <div className="px-5 pb-5 pt-1 md:px-6 md:pb-6">
                  <ul className="space-y-1">
                    {it.checklist.map((c, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <label className="flex min-h-9 flex-1 cursor-pointer items-start gap-2.5 py-1">
                          <input type="checkbox" checked={c.done} onChange={() => tick(i)} className="mt-1 size-5 shrink-0 accent-ink" />
                          <span className={`[overflow-wrap:anywhere] ${c.done ? "text-graphite line-through" : ""}`}>{c.text}</span>
                        </label>
                        <button type="button" aria-label={`Видалити пункт «${c.text}»`} className="grid size-9 shrink-0 place-items-center rounded-full text-graphite hover:bg-paper hover:text-ink" onClick={() => patch(it.slug, { checklist: it.checklist.filter((_, j) => j !== i) })}>×</button>
                      </li>
                    ))}
                  </ul>
                  <form className="mt-2 flex gap-2" onSubmit={(e) => {
                    e.preventDefault();
                    const input = e.currentTarget.elements.namedItem("t") as HTMLInputElement;
                    const text = input.value.trim();
                    if (!text || it.checklist.length >= 20) return;
                    patch(it.slug, { checklist: [...it.checklist, { text: text.slice(0, 160), done: false }] });
                    input.value = "";
                  }}>
                    <input name="t" maxLength={160} placeholder="Свій пункт…" aria-label="Новий пункт чекліста" className="field min-h-11 min-w-0 flex-1 px-3" />
                    <button type="submit" aria-label="Додати пункт" className="grid size-11 shrink-0 place-items-center rounded-xl bg-lime"><IconPlus className="size-4" /></button>
                  </form>

                  <label className="mt-5 block text-sm font-bold" htmlFor={`n-${it.slug}`}>Нотатки</label>
                  <textarea id={`n-${it.slug}`} defaultValue={it.note} maxLength={1000} rows={2} placeholder="Наприклад: попросити рекомендаційний лист у класної керівниці"
                    onBlur={(e) => { if (e.target.value !== it.note) patch(it.slug, { note: e.target.value }); }} className="field mt-1 w-full px-3 py-2" />

                  <label className="mt-4 block text-sm font-bold" htmlFor={`st-${it.slug}`}>Статус</label>
                  <select id={`st-${it.slug}`} value={it.status} onChange={(e) => patch(it.slug, { status: e.target.value })} className="field mt-1 min-h-11 w-full px-3">
                    {Object.entries(statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <a href={it.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline text-sm font-semibold">Офіційне джерело ↗</a>
                    <button type="button" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-graphite hover:text-ink"
                      onClick={() => { if (confirm("Прибрати з трекера? Нотатки й чекліст зникнуть.")) { setItems((xs) => xs.filter((x) => x.slug !== it.slug)); start(() => untrackAction(it.slug).then(refreshMe)); } }}>
                      <IconTrash className="size-4" /> Прибрати з трекера
                    </button>
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
}
