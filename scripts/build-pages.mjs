/**
 * Статична версія сайту для GitHub Pages → папка out/.
 *   SITE_URL=https://user.github.io/repo npm run build:pages
 * GitHub Pages не має сервера, тому входу, кабінету, адмінки й бази тут немає;
 * можливості беруться з content/opportunities/*.json, збережене — у браузері.
 * EXCLUDE=slug1,slug2 — тимчасово не публікувати (наприклад, джерело не відкривається).
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const site = new URL(process.env.SITE_URL || "http://localhost:3000");
const basePath = site.pathname.replace(/\/$/, "");
const tmp = path.join(root, ".pages-build");
fs.rmSync(tmp, { recursive: true, force: true });
for (const d of ["src", "public", "content"]) fs.cpSync(path.join(root, d), path.join(tmp, d), { recursive: true });
for (const f of ["tsconfig.json", "package.json"]) fs.copyFileSync(path.join(root, f), path.join(tmp, f));

for (const slug of (process.env.EXCLUDE || "").split(",").filter(Boolean)) fs.rmSync(path.join(tmp, "content/opportunities", `${slug}.json`));

const rm = (p) => fs.rmSync(path.join(tmp, p), { recursive: true });
["src/app/admin", "src/app/api", "src/app/kabinet", "src/app/uviyty", "src/app/umovy", "src/app/pryvatnist", "src/server", "src/components/community"].forEach(rm);
const write = (p, s) => { fs.mkdirSync(path.dirname(path.join(tmp, p)), { recursive: true }); fs.writeFileSync(path.join(tmp, p), s); };

// спільнота живе в кабінеті, а його тут немає
const dirs = JSON.parse(fs.readFileSync(path.join(tmp, "content/directions.json"), "utf8"));
const community = dirs.find((d) => d.slug === "spilnota");
Object.assign(community, { status: "soon", statusText: "Скоро", planned: [...community.works, ...community.planned], works: [] });
write("content/directions.json", JSON.stringify(dirs));

// серверні дії → порожні заглушки (без входу вони не викликаються)
write("src/app/kabinet/actions.ts", `export const setSavedAction = async (slug: string, on: boolean) => { void slug; void on; return { ok: false }; };
export const clearSavedAction = async () => ({ ok: false });
export const syncSavedAction = async (local: string[]): Promise<string[] | null> => { void local; return null; };
export const trackAction = async (slug: string) => { void slug; return { ok: false }; };
`);
write("src/components/community/TeamCount.tsx", "export const TeamCount = (p: { slug: string }) => { void p; return null; };\n");
write("src/app/mozhlyvosti/actions.ts", `export type ReportState = { ok: boolean; error?: string };
export const reportAction = async (prev: ReportState, fd: FormData): Promise<ReportState> => { void fd; return prev; };
`);
write("src/lib/data.ts", `import { loadOpportunityFiles } from "./content";
import type { DirectionSlug } from "./schema";
export { getDirection, getDirections } from "./content";
export const getOpportunities = async () => loadOpportunityFiles().filter((o) => o.published);
export const getOpportunity = async (slug: string) => (await getOpportunities()).find((o) => o.slug === slug);
export const getOpportunitiesByDirection = async (slug: DirectionSlug) => (await getOpportunities()).filter((o) => o.directions.includes(slug));
`);
for (const f of ["sitemap.ts", "robots.ts", "manifest.ts"]) fs.appendFileSync(path.join(tmp, "src/app", f), '\nexport const dynamic = "force-static";\n');
write("next.config.ts", `export default {
  output: "export", basePath: ${JSON.stringify(basePath)}, images: { unoptimized: true },
  turbopack: { root: ${JSON.stringify(root)}, rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};
`);
const r = spawnSync(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "build"], {
  cwd: tmp, stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_STATIC: "1", NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_SITE_URL: site.href.replace(/\/$/, "") },
});
if (r.status !== 0) process.exit(r.status ?? 1);
fs.rmSync(path.join(root, "out"), { recursive: true, force: true });
fs.renameSync(path.join(tmp, "out"), path.join(root, "out"));
// Next двічі додає підпапку до адреси картинки для соцмереж
if (basePath) {
  for (const f of fs.readdirSync(path.join(root, "out"), { recursive: true })) {
    if (!/\.(html|txt)$/.test(f)) continue;
    const p = path.join(root, "out", f);
    fs.writeFileSync(p, fs.readFileSync(p, "utf8").replaceAll(site.origin + basePath + basePath, site.origin + basePath));
  }
}
fs.writeFileSync(path.join(root, "out", ".nojekyll"), ""); // інакше GitHub сховає папку _next
fs.rmSync(tmp, { recursive: true, force: true });
console.log("Готово: out/");
