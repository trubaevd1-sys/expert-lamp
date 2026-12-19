import { requireAdminPage } from "@/server/page-guards";
import Link from "next/link";
import { countContentReports, countOpenReports, getStats } from "@/server/admin";
import { getAllOpportunitiesRaw } from "@/lib/data";
import { daysBetween, getStatus, todayKyiv } from "@/lib/status";

export const metadata = { title: "Огляд" };

export default async function AdminHome() {
  await requireAdminPage();
  const [s, opps, reports, flags] = await Promise.all([getStats(), getAllOpportunitiesRaw(), countOpenReports(), countContentReports()]);
  const today = todayKyiv(new Date());
  const stale = opps.filter((o) => o.published && daysBetween(o.checkedAt, today) > 30);
  const expired = opps.filter((o) => o.published && getStatus(o, today) === "closed");
  const titles = new Map(opps.map((o) => [o.slug, o.title]));

  const cards = [
    ["Користувачі", s.users, `+${s.newUsers} за 7 днів`],
    ["Можливості", s.published, `опубліковано з ${s.opps}`],
    ["Збережень", s.saved, "у акаунтах"],
    ["У трекерах", s.apps, "заявок відстежують"],
  ] as const;

  return (
    <div className="container-page pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Огляд</h1>
      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([l, n, sub]) => (
          <div key={l} className="rounded-2xl border-2 border-ink bg-white p-4">
            <dt className="text-sm font-bold uppercase tracking-wide text-graphite">{l}</dt>
            <dd className="font-display text-4xl font-black italic">{n}</dd>
            <dd className="text-sm text-graphite">{sub}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border-2 border-ink bg-white p-5">
          <h2 className="text-2xl">Потребують уваги</h2>
          <ul className="mt-3 space-y-2">
            {flags > 0 && <li><Link className="link-underline font-semibold" href="/admin/moderatsiia">Нові скарги у спільноті: {flags}</Link></li>}
            {reports > 0 && <li><Link className="link-underline font-semibold" href="/admin/zvernennia">Нові звернення про помилки: {reports}</Link></li>}
            {stale.map((o) => (
              <li key={o.slug}><Link className="link-underline font-semibold" href={`/admin/mozhlyvosti/${o.slug}`}>{o.title}</Link> <span className="text-sm text-graphite">— не звірялося {daysBetween(o.checkedAt, today)} дн.</span></li>
            ))}
            {expired.map((o) => (
              <li key={o.slug}><Link className="link-underline font-semibold" href={`/admin/mozhlyvosti/${o.slug}`}>{o.title}</Link> <span className="text-sm text-graphite">— завершено, онови або зніми з публікації</span></li>
            ))}
            {stale.length + expired.length + reports + flags === 0 && <li className="text-graphite">Усе свіже. Звіряй умови хоча б раз на 30 днів.</li>}
          </ul>
        </section>
        <section className="rounded-3xl border-2 border-ink bg-white p-5">
          <h2 className="text-2xl">Найпопулярніші</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {s.top.map((t) => <li key={t.slug}><span className="font-semibold">{titles.get(t.slug) ?? t.slug}</span> <span className="text-sm text-graphite">· {t.n}</span></li>)}
            {s.top.length === 0 && <li className="list-none text-graphite">Поки немає даних.</li>}
          </ol>
          <p className="mt-4 text-sm text-graphite">Адміністраторів: {s.admins}. Акаунтів 14–15 років із підтвердженням батьків: {s.guardian}.</p>
        </section>
      </div>
    </div>
  );
}
