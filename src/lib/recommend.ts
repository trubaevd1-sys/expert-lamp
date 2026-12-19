import type { Opportunity } from "./schema";
import { getStatus } from "./status";

/** Чи підходить можливість за віком (невідомий вік у джерелі — не відсікаємо). */
export function fitsAge(o: Pick<Opportunity, "ageMin" | "ageMax">, age: number | null) {
  if (age === null) return true;
  if (o.ageMin !== undefined && age < o.ageMin) return false;
  if (o.ageMax !== undefined && age > o.ageMax) return false;
  return true;
}

/** Підбірка: тільки ті, що ще не завершились і підходять за віком; інтереси піднімають вище. */
export function recommend(opps: Opportunity[], opts: { age: number | null; interests: string[]; exclude: string[]; today: string; limit?: number }) {
  const score = (o: Opportunity) => {
    let s = 0;
    if (o.directions.some((d) => opts.interests.includes(d))) s += 10;
    if (o.ageMin !== undefined || o.ageMax !== undefined) s += 2; // явно для нашого віку
    const st = getStatus(o, opts.today);
    if (st === "closing") s += 4;
    if (st === "open") s += 3;
    if (st === "waiting" || st === "soon") s -= 3;
    return s;
  };
  return opps
    .filter((o) => getStatus(o, opts.today) !== "closed" && fitsAge(o, opts.age) && !opts.exclude.includes(o.slug))
    .map((o) => ({ o, s: score(o) }))
    .sort((a, b) => b.s - a.s || a.o.title.localeCompare(b.o.title, "uk"))
    .slice(0, opts.limit ?? 6)
    .map((x) => x.o);
}

/** «Мій шлях»: який напрям до якого кроку належить. */
export const PATH_STEPS = [
  { key: "learn", title: "Навчання", dirs: ["osvita", "ai"], color: "bg-sky" },
  { key: "exp", title: "Досвід", dirs: ["robota", "volonterstvo", "portfolio"], color: "bg-ember" },
  { key: "team", title: "Команда", dirs: ["podii", "startapy", "spilnota", "mizhnarodne"], color: "bg-flamingo" },
  { key: "project", title: "Проєкт", dirs: ["granty", "fond"], color: "bg-lime" },
] as const;
