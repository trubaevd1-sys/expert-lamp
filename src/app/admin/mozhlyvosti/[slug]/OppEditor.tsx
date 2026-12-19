"use client";

import { keepValues } from "@/lib/keep-values";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteOpportunityAction, saveOpportunityAction, type SaveState } from "../../actions";
import { warmPage } from "../../warm";
import type { Opportunity } from "@/lib/schema";
import { inputCls } from "@/components/Field";
import { REGIONS } from "@/lib/age";

type Opt = { value: string; label: string };

function F({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="font-bold">{label}</span>
      {hint && <span className="block text-sm text-graphite">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export function OppEditor({
  o, isNew, kinds, formats, directions, today,
}: { o: Partial<Opportunity>; isNew: boolean; kinds: Opt[]; formats: Opt[]; directions: Opt[]; today: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<SaveState, FormData>(saveOpportunityAction, { ok: false });
  const [deleting, startDelete] = useTransition();
  const [flags, setFlags] = useState<string[]>(o.flags ?? []);

  useEffect(() => {
    if (state.ok && state.slug) warmPage(state.slug);
    if (state.ok && isNew && state.slug) router.replace(`/admin/mozhlyvosti/${state.slug}`);
  }, [state, isNew, router]);

  const ta = `${inputCls} py-3`;
  return (
    <form onSubmit={keepValues(action)} className="space-y-8">
      <input type="hidden" name="_new" value={isNew ? "1" : "0"} />

      {state.errors && (
        <div role="alert" className="rounded-2xl border-2 border-ink bg-flamingo p-4">
          <p className="font-bold">Не збережено — виправ:</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <section className="grid gap-5 rounded-3xl border-2 border-ink bg-white p-5 md:grid-cols-2 md:p-6">
        <h2 className="text-2xl md:col-span-2">Основне</h2>
        <F label="Slug (адреса)" hint="латиниця, цифри, дефіси; після створення не змінюється">
          <input name="slug" defaultValue={o.slug} readOnly={!isNew} required pattern="[a-z0-9\-]+" className={`${inputCls} ${!isNew ? "bg-paper" : ""}`} />
        </F>
        <label className="flex items-center gap-3 self-end rounded-xl border-2 border-ink bg-lime px-4 py-3 font-bold">
          <input type="checkbox" name="published" defaultChecked={o.published ?? false} className="size-5 accent-ink" /> Опубліковано
        </label>
        <div className="md:col-span-2"><F label="Назва"><input name="title" defaultValue={o.title} required className={inputCls} /></F></div>
        <div className="md:col-span-2"><F label="Коротко для картки" hint="10–220 символів"><textarea name="summary" defaultValue={o.summary} rows={2} maxLength={220} className={ta} /></F></div>
        <div className="md:col-span-2"><F label="Що це" hint="абзаци розділяй порожнім рядком"><textarea name="about" defaultValue={o.about?.join("\n\n")} rows={6} className={ta} /></F></div>
        <F label="Організатор"><input name="organizer" defaultValue={o.organizer} className={inputCls} /></F>
        <F label="Місце"><input name="location" defaultValue={o.location} className={inputCls} /></F>
        <F label="Тип"><select name="kind" defaultValue={o.kind ?? ""} className={inputCls}>{kinds.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</select></F>
        <F label="Формат"><select name="format" defaultValue={o.format ?? ""} className={inputCls}>{formats.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</select></F>
        <details className="rounded-xl border-2 border-ink p-3 md:col-span-2" open={Boolean(o.regions?.length)}>
          <summary className="cursor-pointer font-bold">Області <span className="font-normal text-graphite">— познач, тільки якщо треба приїхати; порожньо = вся Україна</span></summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {REGIONS.filter((r) => r !== "За кордоном").map((r) => (
              <label key={r} className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-3 py-1 text-sm font-semibold has-[:checked]:bg-lime">
                <input type="checkbox" name="regions" value={r} defaultChecked={o.regions?.includes(r)} className="accent-ink" /> {r}
              </label>
            ))}
          </div>
        </details>
        <fieldset className="md:col-span-2">
          <legend className="font-bold">Напрями</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {directions.map((d) => (
              <label key={d.value} className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-3 py-1.5 text-sm font-semibold has-[:checked]:bg-lime">
                <input type="checkbox" name="directions" value={d.value} defaultChecked={o.directions?.includes(d.value as never)} className="accent-ink" /> {d.label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="grid gap-5 rounded-3xl border-2 border-ink bg-white p-5 md:grid-cols-3 md:p-6">
        <h2 className="text-2xl md:col-span-3">Для кого й умови</h2>
        <F label="Вік від"><input name="ageMin" type="number" min={0} max={99} defaultValue={o.ageMin} className={inputCls} /></F>
        <F label="Вік до"><input name="ageMax" type="number" min={0} max={99} defaultValue={o.ageMax} className={inputCls} /></F>
        <F label="Примітка про вік" hint="обов’язково, якщо вік не вказано"><input name="ageNote" defaultValue={o.ageNote} className={inputCls} /></F>
        <div className="md:col-span-3"><F label="Для кого" hint="кожен пункт з нового рядка"><textarea name="audience" defaultValue={o.audience?.join("\n")} rows={3} className={ta} /></F></div>
        <div className="md:col-span-3"><F label="Умови" hint="кожен пункт з нового рядка"><textarea name="conditions" defaultValue={o.conditions?.join("\n")} rows={4} className={ta} /></F></div>
        <F label="Вартість"><input name="cost" defaultValue={o.cost} className={inputCls} placeholder="Безоплатно" /></F>
      </section>

      <section className="grid gap-5 rounded-3xl border-2 border-ink bg-white p-5 md:grid-cols-3 md:p-6">
        <h2 className="text-2xl md:col-span-3">Дати й статус</h2>
        <F label="Дедлайн"><input name="deadline" type="date" defaultValue={o.deadline} className={inputCls} /></F>
        <F label="Набір відкривається"><input name="opensAt" type="date" defaultValue={o.opensAt} className={inputCls} /></F>
        <F label="Дата події"><input name="eventDate" type="date" defaultValue={o.eventDate} className={inputCls} /></F>
        <F label="Кінець періоду"><input name="endDate" type="date" defaultValue={o.endDate} className={inputCls} /></F>
        <F label="Примітка до дедлайну"><input name="deadlineNote" defaultValue={o.deadlineNote} className={inputCls} /></F>
        <F label="Дати текстом"><input name="eventDateText" defaultValue={o.eventDateText} className={inputCls} placeholder="5–7 березня 2027" /></F>
        <F label="Ручний статус">
          <select name="manualStatus" defaultValue={o.manualStatus ?? ""} className={inputCls}>
            <option value="">— за датами —</option><option value="waiting">Набір не оголошено</option><option value="closed">Завершено</option>
          </select>
        </F>
        <div className="md:col-span-3"><F label="Пояснення ручного статусу"><input name="manualStatusNote" defaultValue={o.manualStatusNote} className={inputCls} /></F></div>
      </section>

      <section className="grid gap-5 rounded-3xl border-2 border-ink bg-white p-5 md:grid-cols-2 md:p-6">
        <h2 className="text-2xl md:col-span-2">Джерело й безпека</h2>
        <F label="Офіційне джерело (URL)"><input name="sourceUrl" type="url" defaultValue={o.sourceUrl} required className={inputCls} /></F>
        <F label="Назва джерела"><input name="sourceName" defaultValue={o.sourceName} required className={inputCls} /></F>
        <F label="Дата звірки умов" hint="став сьогоднішню тільки після звірки з джерелом">
          <input name="checkedAt" type="date" defaultValue={o.checkedAt ?? today} max={today} required className={inputCls} />
        </F>
        <fieldset>
          <legend className="font-bold">Попередження</legend>
          <div className="mt-2 space-y-2">
            {[["job-safety", "Безпека пошуку роботи"], ["minors-work", "Умови праці до 18"], ["obligation", "Є зобов’язання"]].map(([v, l]) => (
              <label key={v} className="flex items-center gap-2">
                <input type="checkbox" name="flags" value={v} checked={flags.includes(v)} onChange={(e) => setFlags((f) => e.target.checked ? [...f, v] : f.filter((x) => x !== v))} className="size-5 accent-ink" /> {l}
              </label>
            ))}
          </div>
        </fieldset>
        {flags.includes("obligation") && (
          <div className="md:col-span-2"><F label="Яке зобов’язання"><textarea name="obligationNote" defaultValue={o.obligationNote} rows={2} className={ta} /></F></div>
        )}
      </section>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-white p-3 shadow-[5px_5px_0_#0A0A0A]">
        <button type="submit" disabled={pending} className="btn-primary">{pending ? "Зберігаємо…" : "Зберегти"}</button>
        {!isNew && o.slug && (
          <>
            <a href={`/mozhlyvosti/${o.slug}`} target="_blank" className="link-underline font-semibold">Подивитись на сайті ↗</a>
            <button type="button" disabled={deleting} className="ml-auto rounded-full border-2 border-ink bg-flamingo px-4 py-2 font-bold"
              onClick={() => { if (confirm("Видалити назавжди? Краще зняти з публікації.")) startDelete(async () => { await deleteOpportunityAction(o.slug!); warmPage(o.slug!); router.replace("/admin/mozhlyvosti"); }); }}>
              Видалити
            </button>
          </>
        )}
        <p role="status" className="font-semibold">{state.ok ? `✓ ${state.message}` : ""}</p>
      </div>
    </form>
  );
}
