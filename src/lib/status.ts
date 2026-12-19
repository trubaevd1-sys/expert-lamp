/**
 * Статус можливості рахується від сьогоднішньої дати — у браузері,
 * тому прострочені стають «Завершено» без перезбірки сайту.
 */
import type { Opportunity } from "./schema";

export type StatusKey = "open" | "closing" | "upcoming" | "running" | "soon" | "ongoing" | "waiting" | "closed" | "unknown";

export const STATUS_LABEL: Record<StatusKey, string> = {
  open: "Набір триває",
  closing: "Дедлайн скоро",
  upcoming: "Подія попереду",
  running: "Триває зараз",
  soon: "Скоро відкриється",
  ongoing: "Доступно завжди",
  waiting: "Набір не оголошено",
  closed: "Завершено",
  unknown: "Дату перевір у джерелі",
};

/** Скільки днів до дедлайну вважаємо «скоро». */
export const CLOSING_DAYS = 14;

type Timed = Pick<Opportunity, "opensAt" | "deadline" | "eventDate" | "endDate" | "manualStatus">;

/** Дата, після якої можливість завершується. */
export function lastDay(o: Timed): string | undefined {
  return o.deadline ?? o.endDate ?? o.eventDate;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10));
  const b = Date.UTC(+toIso.slice(0, 4), +toIso.slice(5, 7) - 1, +toIso.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

/**
 * @param today РРРР-ММ-ДД або null (ще невідомо — наприклад, під час збірки)
 */
export function getStatus(o: Timed, today: string | null): StatusKey {
  if (o.manualStatus === "closed") return "closed";
  const end = lastDay(o);
  if (today && end && end < today) return "closed";
  if (o.manualStatus === "waiting") return "waiting";
  if (today && o.opensAt && o.opensAt > today) return "soon";
  if (!end) return "ongoing";
  if (!today) return "unknown";
  if (!o.deadline) return o.eventDate && o.eventDate > today ? "upcoming" : "running";
  return daysBetween(today, o.deadline) <= CLOSING_DAYS ? "closing" : "open";
}

/** Порядок: активні з найближчим дедлайном → постійні → не оголошені → завершені. */
export function sortForCatalog<T extends Timed & { title: string }>(items: T[], today: string | null): T[] {
  const rank: Record<StatusKey, number> = { closing: 0, open: 0, upcoming: 0, running: 0, unknown: 0, soon: 1, ongoing: 1, waiting: 2, closed: 3 };
  return [...items].sort((a, b) => {
    const ra = rank[getStatus(a, today)];
    const rb = rank[getStatus(b, today)];
    if (ra !== rb) return ra - rb;
    const da = lastDay(a) ?? "9999";
    const db = lastDay(b) ?? "9999";
    if (ra === 3) return db.localeCompare(da); // завершені: найсвіжіші вище
    if (da !== db) return da.localeCompare(db);
    return a.title.localeCompare(b.title, "uk");
  });
}

/** Сьогоднішня дата за Києвом у форматі РРРР-ММ-ДД. */
export function todayKyiv(now: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
