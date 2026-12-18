import { requireAdminPage } from "@/server/page-guards";
import { getAllOpportunitiesRaw } from "@/lib/data";
import { getLinkChecks } from "@/server/admin";
import { STATUS_LABEL, daysBetween, getStatus, todayKyiv } from "@/lib/status";
import { OppTable, type Row } from "./OppTable";

export const metadata = { title: "Можливості" };

export default async function AdminOpps() {
  await requireAdminPage();
  const [opps, links] = await Promise.all([getAllOpportunitiesRaw(), getLinkChecks()]);
  const today = todayKyiv(new Date());
  const rows: Row[] = opps.map((o) => {
    const l = links.get(o.slug);
    return {
      slug: o.slug, title: o.title, published: o.published, status: STATUS_LABEL[getStatus(o, today)],
      checkedAt: o.checkedAt, daysSince: daysBetween(o.checkedAt, today), sourceUrl: o.sourceUrl,
      link: l && l.url === o.sourceUrl ? { ok: Boolean(l.ok), status: l.status, error: l.error, checkedAt: l.checked_at } : null,
    };
  });
  return (
    <div className="container-page pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Можливості</h1>
      <p className="mt-2 max-w-3xl text-graphite">
        Правило: перед публікацією відкрий джерело й звір кожну умову. Перевірка посилань показує лише, чи сайт відповідає, — умови звіряє людина.
      </p>
      <div className="mt-6"><OppTable rows={rows} /></div>
    </div>
  );
}
