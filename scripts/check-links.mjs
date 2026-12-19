/**
 * Чи відкриваються джерела з content/opportunities/*.json і чи давно їх звіряли.
 *   npm run check:links
 * Код виходу 1 — є що виправити. Звіт у Markdown іде на екран і в $REPORT_FILE (для GitHub Actions).
 * Частина сайтів не пускає програми (401, 403, 405, 429) — це не помилка, їх перевіряє людина.
 */
import fs from "node:fs";
import path from "node:path";

const STALE_DAYS = 45;
const dir = path.join("content", "opportunities");
const items = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((o) => o.published);
const today = new Date().toISOString().slice(0, 10);
const days = (iso) => Math.round((Date.parse(today) - Date.parse(iso)) / 86_400_000);

async function probe(url) {
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "Mozilla/5.0 (compatible; linkcheck/1.0)", Accept: "text/html,*/*" } });
      await r.body?.cancel();
      if ([401, 403, 405, 429].includes(r.status)) return { state: "manual", note: `код ${r.status}` };
      if (r.ok) return { state: "ok" };
      last = { state: "broken", note: `код ${r.status}` };
    } catch (e) {
      last = { state: "broken", note: e.name === "TimeoutError" ? "не відповідає" : e.cause?.code ?? e.message };
    }
  }
  return last;
}

const queue = [...items], res = new Map();
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let o = queue.shift(); o; o = queue.shift()) res.set(o.slug, await probe(o.sourceUrl));
}));

const closed = (o) => o.manualStatus === "closed" || (o.deadline ?? o.endDate ?? o.eventDate ?? "9999") < today;
const line = (o, note) => `- [ ] **${o.title}** (\`${o.slug}\`): ${note}, ${o.sourceUrl}`;
const broken = items.filter((o) => res.get(o.slug).state === "broken");
const manual = items.filter((o) => res.get(o.slug).state === "manual");
const stale = items.filter((o) => !closed(o) && days(o.checkedAt) > STALE_DAYS);
const report = [
  `Перевірено джерел: ${items.length}, ${today}.`,
  broken.length && `\n### Не відкриваються\n${broken.map((o) => line(o, res.get(o.slug).note)).join("\n")}`,
  stale.length && `\n### Давно не звіряли умови\n${stale.map((o) => line(o, `${days(o.checkedAt)} дн.`)).join("\n")}`,
  manual.length && `\n### Відкрий вручну: сайт не пускає автоматичну перевірку\n${manual.map((o) => line(o, res.get(o.slug).note)).join("\n")}`,
].filter(Boolean).join("\n");
console.log(report);
if (process.env.REPORT_FILE) fs.writeFileSync(process.env.REPORT_FILE, report + "\n");
process.exit(broken.length + stale.length > 0 ? 1 : 0);
