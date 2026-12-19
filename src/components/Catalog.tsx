"use client";

import { useMemo, useState, useId } from "react";
import { useSearchParams } from "next/navigation";
import { OpportunityCard, type CardData } from "./OpportunityCard";
import { useToday } from "@/lib/client-hooks";
import { daysBetween, getStatus, sortForCatalog } from "@/lib/status";
import { IconClose, IconSearch } from "./icons";
import { FORMATS } from "@/lib/schema";
import { REGIONS } from "@/lib/age";

const PLACES: readonly string[] = REGIONS.filter((r) => r !== "За кордоном");

type DirOption = { slug: string; title: string; count: number };
type CatalogItem = CardData & { searchText: string };

type Filters = {
  q: string;
  dir: string;
  age: string;
  region: string;
  format: "" | keyof typeof FORMATS;
  deadline: "" | "30" | "90" | "none";
  hideClosed: boolean;
};

const DEFAULTS: Filters = { q: "", dir: "", age: "", region: "", format: "", deadline: "", hideClosed: false };

function readFilters(sp: URLSearchParams | null): Filters {
  if (!sp) return DEFAULTS;
  const f = sp.get("format");
  const d = sp.get("deadline");
  return {
    q: sp.get("q") ?? "",
    dir: sp.get("dir") ?? "",
    age: (sp.get("age") ?? "").replace(/\D/g, "").slice(0, 2),
    region: PLACES.includes(sp.get("region") ?? "") ? sp.get("region")! : "",
    format: f === "online" || f === "offline" || f === "hybrid" ? f : "",
    deadline: d === "30" || d === "90" || d === "none" ? d : "",
    hideClosed: sp.get("closed") === "0",
  };
}

function writeUrl(f: Filters) {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.dir) sp.set("dir", f.dir);
  if (f.age) sp.set("age", f.age);
  if (f.region) sp.set("region", f.region);
  if (f.format) sp.set("format", f.format);
  if (f.deadline) sp.set("deadline", f.deadline);
  if (f.hideClosed) sp.set("closed", "0");
  const qs = sp.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

const norm = (s: string) => s.toLocaleLowerCase("uk").replace(/[’'ʼ`]/g, "").replace(/ё/g, "е");

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 rounded-full border-2 border-ink px-3.5 py-1.5 text-sm font-bold transition-colors ${active ? "bg-ink text-lime" : "bg-white hover:bg-lime"}`}
    >
      {children}
    </button>
  );
}

export function Catalog({ items, directions }: { items: CatalogItem[]; directions: DirOption[] }) {
  const sp = useSearchParams();
  const [f, setF] = useState<Filters>(() => readFilters(sp));
  const today = useToday();
  const ids = { q: useId(), age: useId(), region: useId() };

  const update = (patch: Partial<Filters>) => {
    setF((prev) => {
      const next = { ...prev, ...patch };
      writeUrl(next);
      return next;
    });
  };

  const result = useMemo(() => {
    const q = norm(f.q.trim());
    const age = f.age ? Number(f.age) : null;
    const filtered = items.filter((o) => {
      if (q && !q.split(/\s+/).every((w) => o.searchText.includes(w))) return false;
      if (f.dir && !o.directions.includes(f.dir as CardData["directions"][number])) return false;
      if (age !== null) {
        if (o.ageMin !== undefined && age < o.ageMin) return false;
        if (o.ageMax !== undefined && age > o.ageMax) return false;
      }
      // ховаємо лише те, куди треба їхати в іншу область; онлайн і всеукраїнське лишаємо
      if (f.region && o.format === "offline" && o.regions?.length && !(o.regions as string[]).includes(f.region)) return false;
      if (f.format === "online" && o.format === "offline") return false;
      if (f.format === "offline" && o.format === "online") return false;
      if (f.format === "hybrid" && o.format !== "hybrid") return false;
      const s = getStatus(o, today);
      if (f.hideClosed && s === "closed") return false;
      if (f.deadline === "none" && o.deadline) return false;
      if (f.deadline === "30" || f.deadline === "90") {
        if (!o.deadline || s === "closed") return false;
        if (today && daysBetween(today, o.deadline) > Number(f.deadline)) return false;
      }
      return true;
    });
    return sortForCatalog(filtered, today);
  }, [items, f, today]);

  const activeCount = [f.q, f.dir, f.age, f.region, f.format, f.deadline].filter(Boolean).length + (f.hideClosed ? 1 : 0);
  const closedFrom = result.findIndex((o) => getStatus(o, today) === "closed");

  return (
    <div className="grid gap-8 lg:grid-cols-[19rem_1fr] lg:gap-10">
      {/* ---------- Фільтри ---------- */}
      <form
        role="search"
        aria-label="Пошук і фільтри"
        onSubmit={(e) => e.preventDefault()}
        className="h-fit space-y-6 rounded-2xl border-2 border-ink bg-paper p-5 lg:sticky lg:top-24"
      >
        <div>
          <label htmlFor={ids.q} className="font-display text-lg font-black italic">Пошук</label>
          <div className="relative mt-2">
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2" />
            <input
              id={ids.q}
              type="search"
              value={f.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Хакатон, грант, курс…"
              className="min-h-12 w-full rounded-xl border-2 border-ink bg-white py-2 pl-11 pr-3 text-base placeholder:text-graphite"
            />
          </div>
        </div>

        <fieldset>
          <legend className="font-display text-lg font-black italic">Напрям</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip active={!f.dir} onClick={() => update({ dir: "" })}>Усі</Chip>
            {directions.map((d) => (
              <Chip key={d.slug} active={f.dir === d.slug} onClick={() => update({ dir: f.dir === d.slug ? "" : d.slug })}>
                {d.title} <span className="opacity-60">{d.count}</span>
              </Chip>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={ids.age} className="font-display text-lg font-black italic">Мій вік</label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id={ids.age}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={f.age}
              onChange={(e) => update({ age: e.target.value.replace(/\D/g, "").slice(0, 2) })}
              placeholder="напр. 16"
              aria-describedby={`${ids.age}-hint`}
              className="min-h-12 w-28 rounded-xl border-2 border-ink bg-white px-3 text-base placeholder:text-graphite"
            />
            {f.age && (
              <button type="button" onClick={() => update({ age: "" })} className="grid size-10 place-items-center rounded-full border-2 border-ink bg-white" aria-label="Очистити вік">
                <IconClose className="size-4" />
              </button>
            )}
          </div>
          <p id={`${ids.age}-hint`} className="mt-1.5 text-sm text-graphite">Можливості без вказаного віку теж показуємо.</p>
        </div>

        <div>
          <label htmlFor={ids.region} className="font-display text-lg font-black italic">Моя область</label>
          <select
            id={ids.region}
            value={f.region}
            onChange={(e) => update({ region: e.target.value })}
            aria-describedby={`${ids.region}-hint`}
            className="mt-2 min-h-12 w-full rounded-xl border-2 border-ink bg-white px-3 text-base"
          >
            <option value="">Будь-яка</option>
            {PLACES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <p id={`${ids.region}-hint`} className="mt-1.5 text-sm text-graphite">Онлайн, всеукраїнські й закордонні теж показуємо.</p>
        </div>

        <fieldset>
          <legend className="font-display text-lg font-black italic">Формат</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip active={!f.format} onClick={() => update({ format: "" })}>Будь-який</Chip>
            <Chip active={f.format === "online"} onClick={() => update({ format: f.format === "online" ? "" : "online" })}>Онлайн</Chip>
            <Chip active={f.format === "offline"} onClick={() => update({ format: f.format === "offline" ? "" : "offline" })}>Офлайн</Chip>
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-lg font-black italic">Дедлайн</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip active={!f.deadline} onClick={() => update({ deadline: "" })}>Будь-який</Chip>
            <Chip active={f.deadline === "30"} onClick={() => update({ deadline: f.deadline === "30" ? "" : "30" })}>За 30 днів</Chip>
            <Chip active={f.deadline === "90"} onClick={() => update({ deadline: f.deadline === "90" ? "" : "90" })}>За 3 місяці</Chip>
            <Chip active={f.deadline === "none"} onClick={() => update({ deadline: f.deadline === "none" ? "" : "none" })}>Без дедлайну</Chip>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={f.hideClosed}
              onChange={(e) => update({ hideClosed: e.target.checked })}
              className="size-5 accent-ink"
            />
            Сховати завершені
          </label>
        </fieldset>

        {activeCount > 0 && (
          <button type="button" onClick={() => update(DEFAULTS)} className="w-full rounded-full border-2 border-ink bg-white py-2.5 font-bold hover:bg-ink hover:text-white">
            Скинути фільтри ({activeCount})
          </button>
        )}
      </form>

      {/* ---------- Результати ---------- */}
      <section aria-labelledby="results-title">
        <h2 id="results-title" className="sr-only">Результати</h2>
        <p aria-live="polite" className="mb-5 font-semibold">
          Знайдено: <span className="font-display text-xl font-black italic">{result.length}</span>
        </p>
        {result.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-ink p-8 text-center">
            <p className="font-display text-2xl font-black italic">Нічого не знайшли</p>
            <p className="mt-2 text-graphite">Спробуй інше слово або прибери частину фільтрів.</p>
            <button type="button" onClick={() => update(DEFAULTS)} className="btn-ghost mt-5">Скинути все</button>
          </div>
        ) : (
          <>
            {result.slice(0, closedFrom === -1 ? undefined : closedFrom).length > 0 && (
              <ul className="grid gap-5 md:grid-cols-2">
                {result.slice(0, closedFrom === -1 ? undefined : closedFrom).map((o) => (
                  <li key={o.slug}><OpportunityCard o={o} /></li>
                ))}
              </ul>
            )}
            {closedFrom !== -1 && (
              <>
                <h3 className="mb-5 mt-10 flex items-center gap-3 text-2xl">
                  Завершені <span className="h-1 flex-1 bg-ink" aria-hidden />
                </h3>
                <ul className="grid gap-5 opacity-80 md:grid-cols-2">
                  {result.slice(closedFrom).map((o) => (
                    <li key={o.slug}><OpportunityCard o={o} /></li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
