import type { MetadataRoute } from "next";
import { getDirections, getOpportunities } from "@/lib/data";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE.url.replace(/\/$/, "");
  const pages = ["", "/mozhlyvosti", "/napriamy", "/pidtrymka", "/pro-proekt"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  const opps = getOpportunities().map((o) => ({
    url: `${base}/mozhlyvosti/${o.slug}`,
    lastModified: o.checkedAt,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  const dirs = getDirections().map((d) => ({
    url: `${base}/napriamy/${d.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...pages, ...opps, ...dirs];
}
