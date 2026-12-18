/**
 * Публічні дані сайту. Можливості живуть у базі даних (адмінка їх редагує),
 * напрями — у content/directions.json.
 *
 * Читання кешується ('use cache' + тег "opportunities"); адмінка після зміни
 * викликає updateTag("opportunities"), і сторінки оновлюються.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { q } from "@/server/db";
import { opportunitySchema, type DirectionSlug, type Opportunity } from "./schema";

export { getDirection, getDirections } from "./content";

export const OPP_TAG = "opportunities";

function parseRow(row: { data: string; published: number }): Opportunity | null {
  const parsed = opportunitySchema.safeParse({ ...JSON.parse(row.data), published: Boolean(row.published) });
  return parsed.success ? parsed.data : null;
}

/** Усі можливості, включно з чернетками (для адмінки). */
export async function getAllOpportunitiesRaw(): Promise<Opportunity[]> {
  const rows = await q<{ data: string; published: number }>("SELECT data, published FROM opportunities ORDER BY slug");
  return rows.map(parseRow).filter((o): o is Opportunity => o !== null);
}

/** Опубліковані можливості. */
export async function getOpportunities(): Promise<Opportunity[]> {
  "use cache";
  cacheTag(OPP_TAG);
  cacheLife("hours");
  return (await getAllOpportunitiesRaw()).filter((o) => o.published);
}

export async function getOpportunity(slug: string): Promise<Opportunity | undefined> {
  return (await getOpportunities()).find((o) => o.slug === slug);
}

export async function getOpportunitiesByDirection(slug: DirectionSlug): Promise<Opportunity[]> {
  return (await getOpportunities()).filter((o) => o.directions.includes(slug));
}
