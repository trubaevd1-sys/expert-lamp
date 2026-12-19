import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getApplications, APP_STATUSES } from "@/server/account";
import { getOpportunities } from "@/lib/data";
import { getStatus, STATUS_LABEL, todayKyiv } from "@/lib/status";
import { formatDate } from "@/lib/format";
import { AppPage, Loading } from "@/components/AppPage";
import { Tracker } from "./Tracker";

export const metadata: Metadata = { title: "Мої заявки" };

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
      when: o.deadline ? `до ${formatDate(o.deadline)}` : o.eventDateText ?? (o.eventDate ? formatDate(o.eventDate) : "Без дедлайну"),
      statusLabel: STATUS_LABEL[getStatus(o, today)],
    }];
  });
  return <Tracker items={items} statuses={APP_STATUSES} />;
}

export default function ApplicationsPage() {
  return (
    <AppPage title="Мої заявки" wide bare>
      <p className="mb-5 max-w-2xl text-graphite">Що плануєш, що подано і що чекає результату. Зміни зберігаються самі.</p>
      <Suspense fallback={<Loading className="h-64 rounded-3xl bg-white" />}><List /></Suspense>
    </AppPage>
  );
}
