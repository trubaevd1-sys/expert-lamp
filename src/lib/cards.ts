import type { CardData } from "@/components/OpportunityCard";
import type { Opportunity } from "./schema";
import { getDirection } from "./content";

/** Мінімум даних для картки — щоб не тягнути все в браузер. */
export function toCard(o: Opportunity): CardData {
  const color = getDirection(o.directions[0])?.color ?? "lime";
  return {
    slug: o.slug,
    title: o.title,
    summary: o.summary,
    kind: o.kind,
    format: o.format,
    location: o.location,
    regions: o.regions,
    ageMin: o.ageMin,
    ageMax: o.ageMax,
    ageNote: o.ageNote,
    opensAt: o.opensAt,
    deadline: o.deadline,
    eventDate: o.eventDate,
    endDate: o.endDate,
    eventDateText: o.eventDateText,
    manualStatus: o.manualStatus,
    manualStatusNote: o.manualStatusNote,
    directions: o.directions,
    color,
  };
}
