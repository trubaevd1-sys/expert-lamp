import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getApplications, APP_STATUSES } from "@/server/account";
import { getOpportunities } from "@/lib/data";
import { daysBetween, getStatus, STATUS_LABEL, todayKyiv } from "@/lib/status";
import { formatDate } from "@/lib/format";
import { AppPage, Loading } from "@/components/AppPage";
import { Tracker } from "./Tracker";

export const metadata: Metadata = { title: "Мої заявки" };

/** Спершу найближчі дедлайни, далі — без дедлайну, в кінці — ті, що минули. */
const order = (left: number | null) => (left === null ? 1e6 : left < 0 ? 2e6 : left);

async function List() {
  const u = await requireUserPage();
  const today = todayKyiv(new Date());
  const [apps, opps] = await Promise.all([getApplications(u.id), getOpportunities()]);
  const bySlug = new Map(opps.map((o) => [o.slug, o]));
  const items = apps.flatMap((a) => {
    const o = bySlug.get(a.slug);
    if (!o) return [];
    return [{
      slug: a.slug, title: o.title, status: a.status, note: a.note, checklist: a.checklist, sourceUrl: o.sourceUrl,
      when: o.deadline ? `до ${formatDate(o.deadline)}` : `${o.eventDateText ?? (o.eventDate ? formatDate(o.eventDate) : "Без дедлайну")} · ${STATUS_LABEL[getStatus(o, today)]}`,
      left: o.deadline ? daysBetween(today, o.deadline) : null,
      similar: `/mozhlyvosti?dir=${o.directions[0]}`,
    }];
  }).sort((a, b) => order(a.left) - order(b.left));
  return (
    <>
      <Tracker items={items} statuses={APP_STATUSES} />
      {items.length > 0 && u.email && !u.reminders && <p className="mt-6 text-graphite">Щоб не проґавити дедлайн, <Link href="/kabinet/profil#nahaduvannia" className="link-underline font-semibold text-ink">увімкни нагадування на пошту</Link>.</p>}
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <AppPage title="Мої заявки" wide bare>
      <Suspense fallback={<Loading className="h-64 rounded-3xl bg-white" />}><List /></Suspense>
    </AppPage>
  );
}
