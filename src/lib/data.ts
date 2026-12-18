/**
 * Завантаження даних з папки content/. Працює на сервері під час збірки.
 * Кожен файл перевіряється схемою — помилка зупиняє збірку з поясненням.
 *
 * Щоб пізніше перейти на базу даних, достатньо замінити реалізацію цих функцій.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  directionSchema,
  opportunitySchema,
  type Direction,
  type DirectionSlug,
  type Opportunity,
} from "./schema";

const CONTENT = path.join(process.cwd(), "content");

function formatIssues(file: string, error: z.ZodError) {
  return `\n✖ ${file}\n` + error.issues.map((i) => `   • ${i.path.join(".") || "(файл)"}: ${i.message}`).join("\n");
}

let oppCache: Opportunity[] | null = null;

/** Усі можливості, включно з чернетками. */
export function getAllOpportunitiesRaw(): Opportunity[] {
  if (oppCache) return oppCache;
  const dir = path.join(CONTENT, "opportunities");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const errors: string[] = [];
  const items: Opportunity[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    let json: unknown;
    try {
      json = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    } catch (e) {
      errors.push(`\n✖ ${file}\n   • Невалідний JSON: ${(e as Error).message}`);
      continue;
    }
    const parsed = opportunitySchema.safeParse(json);
    if (!parsed.success) {
      errors.push(formatIssues(file, parsed.error));
      continue;
    }
    if (parsed.data.slug + ".json" !== file) {
      errors.push(`\n✖ ${file}\n   • slug "${parsed.data.slug}" має збігатися з назвою файлу`);
    }
    if (seen.has(parsed.data.slug)) errors.push(`\n✖ ${file}\n   • Дублікат slug`);
    seen.add(parsed.data.slug);
    items.push(parsed.data);
  }
  if (errors.length) {
    throw new Error("Помилки в content/opportunities:" + errors.join(""));
  }
  oppCache = items;
  return items;
}

/** Опубліковані можливості. */
export function getOpportunities(): Opportunity[] {
  return getAllOpportunitiesRaw().filter((o) => o.published);
}

export function getOpportunity(slug: string): Opportunity | undefined {
  return getOpportunities().find((o) => o.slug === slug);
}

let dirCache: Direction[] | null = null;

export function getDirections(): Direction[] {
  if (dirCache) return dirCache;
  const json = JSON.parse(fs.readFileSync(path.join(CONTENT, "directions.json"), "utf8"));
  const parsed = z.array(directionSchema).length(12).safeParse(json);
  if (!parsed.success) throw new Error("Помилки в content/directions.json:" + formatIssues("directions.json", parsed.error));
  dirCache = parsed.data.sort((a, b) => a.number - b.number);
  return dirCache;
}

export function getDirection(slug: string): Direction | undefined {
  return getDirections().find((d) => d.slug === slug);
}

export function getOpportunitiesByDirection(slug: DirectionSlug): Opportunity[] {
  return getOpportunities().filter((o) => o.directions.includes(slug));
}
