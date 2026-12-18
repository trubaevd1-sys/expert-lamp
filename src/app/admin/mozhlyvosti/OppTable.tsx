"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkLinksAction, markCheckedAction, setPublishedAction } from "../actions";
import { warmPage } from "../warm";
import { IconExternal, IconPlus, IconSearch } from "@/components/icons";

export type Row = {
  slug: string; title: string; published: boolean; status: string; checkedAt: string; daysSince: number;
  sourceUrl: string; link: { ok: boolean; status: number | null; error: string | null; checkedAt: string } | null;
};

export function OppTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [qText, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "draft" | "stale" | "broken">("all");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");

  const shown = useMemo(() => {
    const t = qText.trim().toLowerCase();
    return rows.filter((r) =>
      (!t || r.title.toLowerCase().includes(t) || r.slug.includes(t)) &&
      (only === "all" || (only === "draft" && !r.published) || (only === "stale" && r.daysSince > 30) || (only === "broken" && r.link && !r.link.ok)),
    );
  }, [rows, qText, only]);

  const act = (fn: () => Promise<unknown>, done?: string) =>
    start(async () => { await fn(); if (done) setMsg(done); router.refresh(); });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Пошук</span>
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2" />
          <input value={qText} onChange={(e) => setQ(e.target.value)} placeholder="Назва або slug" className="min-h-12 w-full rounded-xl border-2 border-ink bg-white pl-10 pr-3" />
        </label>
        <select value={only} onChange={(e) => setOnly(e.target.value as typeof only)} aria-label="Фільтр" className="min-h-12 rounded-xl border-2 border-ink bg-white px-3 font-semibold">
          <option value="all">Усі</option>
          <option value="draft">Чернетки</option>
          <option value="stale">Не звірялись 30+ днів</option>
          <option value="broken">Биті посилання</option>
        </select>
        <button type="button" disabled={pending} className="min-h-12 rounded-full border-2 border-ink bg-white px-4 font-bold hover:bg-sky"
          onClick={() => act(async () => { const r = await checkLinksAction(); setMsg(`Перевірено ${r.total}, проблемних: ${r.broken}`); })}>
          {pending ? "Працюємо…" : "Перевірити посилання"}
        </button>
        <Link href="/admin/mozhlyvosti/nova" className="btn-primary"><IconPlus className="size-5" /> Нова</Link>
      </div>
      {msg && <p role="status" className="mt-3 font-semibold">{msg}</p>}

      <div className="relative mt-5 overflow-x-auto rounded-2xl border-2 border-ink bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b-2 border-ink bg-paper">
            <tr>
              <th scope="col" className="p-3">Можливість</th>
              <th scope="col" className="p-3">Статус</th>
              <th scope="col" className="p-3">Звірено</th>
              <th scope="col" className="p-3">Джерело</th>
              <th scope="col" className="p-3"><span className="sr-only">Дії</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.slug} className="border-b border-ink/10 align-top last:border-0">
                <td className="p-3">
                  <Link href={`/admin/mozhlyvosti/${r.slug}`} className="link-underline font-bold">{r.title}</Link>
                  <div className="text-xs text-graphite">{r.slug}</div>
                </td>
                <td className="p-3">
                  <span className={`tag ${r.published ? "bg-lime" : "bg-paper"}`}>{r.published ? "Опубліковано" : "Чернетка"}</span>
                  <div className="mt-1 text-xs text-graphite">{r.status}</div>
                </td>
                <td className={`p-3 ${r.daysSince > 30 ? "font-bold text-[#B42318]" : ""}`}>{r.checkedAt}<div className="text-xs font-normal text-graphite">{r.daysSince} дн. тому</div></td>
                <td className="p-3">
                  <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline">Відкрити <IconExternal className="size-3.5" /></a>
                  {r.link && <div className={`text-xs ${r.link.ok ? "text-graphite" : "font-bold text-[#B42318]"}`}>{r.link.ok ? `✓ ${r.link.status}` : `✗ ${r.link.status ?? r.link.error}`}</div>}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" disabled={pending} className="rounded-full border-2 border-ink px-3 py-1 font-bold hover:bg-lime"
                      title="Натискай тільки після того, як відкрив(-ла) джерело і звірив(-ла) умови"
                      onClick={() => { if (confirm(`Ти відкрив(-ла) джерело й звірив(-ла) умови «${r.title}»?`)) act(() => markCheckedAction(r.slug).then(() => warmPage(r.slug)), "Дату перевірки оновлено"); }}>
                      Звірено сьогодні
                    </button>
                    <button type="button" disabled={pending} className="rounded-full border-2 border-ink px-3 py-1 font-bold hover:bg-paper"
                      onClick={() => act(() => setPublishedAction(r.slug, !r.published).then(() => warmPage(r.slug)))}>
                      {r.published ? "Зняти" : "Опублікувати"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
