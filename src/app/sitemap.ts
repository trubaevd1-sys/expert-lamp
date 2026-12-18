import type { MetadataRoute } from "next";
import { getDirections, getOpportunities } from "@/lib/data";
import { IS_STATIC, SITE } from "@/lib/site";
import { GUIDES } from "@/lib/guides";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, "");
  const pages = ["", "/mozhlyvosti", "/napriamy", "/gaidy", "/pidtrymka", "/pro-proekt", ...(IS_STATIC ? [] : ["/umovy", "/pryvatnist"])].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  const opps = (await getOpportunities()).map((o) => ({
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
  const guides = GUIDES.map((g) => ({ url: `${base}/gaidy/${g.slug}`, changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...pages, ...opps, ...dirs, ...guides];
}
