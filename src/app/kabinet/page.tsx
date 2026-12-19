import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getApplications, getSaved, APP_STATUSES } from "@/server/account";
import { findMember } from "@/server/community";
import { getDirections, getOpportunities } from "@/lib/data";
import { ageOn } from "@/lib/age";
import { getStatus, todayKyiv, daysBetween, STATUS_LABEL } from "@/lib/status";
import { recommend, PATH_STEPS } from "@/lib/recommend";
import { formatDate, pluralDays, pluralYears } from "@/lib/format";
import { Loading } from "@/components/AppPage";
import { ProfileHeader } from "@/components/community/ProfileHeader";
import { SaveButton } from "@/components/SaveButton";
import { IconArrow, IconCalendar, IconGear } from "@/components/icons";

export const metadata: Metadata = { title: "Мій профіль" };

async function Dashboard() {
  const u = await requireUserPage();
  const today = todayKyiv(new Date());
  const age = u.birthDate ? ageOn(u.birthDate, today) : null;
  const [opps, saved, apps, self] = await Promise.all([getOpportunities(), getSaved(u.id), getApplications(u.id), u.username ? findMember(u.id, u.username) : undefined]);
  const bySlug = new Map(opps.map((o) => [o.slug, o]));
  const mine = [...new Set([...saved, ...apps.map((a) => a.slug)])].map((s) => bySlug.get(s)).filter((o) => !!o);

  const deadlines = mine
    .filter((o) => o.deadline && ["open", "closing"].includes(getStatus(o, today)))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
    .slice(0, 4);
  const recs = recommend(opps, { age, interests: u.interests, exclude: mine.map((o) => o.slug), today });

  const completeness = [u.hasAvatar, u.lastName, u.bio, u.gender, u.region, u.interests.length > 0];
  const pct = Math.round(((completeness.filter(Boolean).length + 2) / (completeness.length + 2)) * 100);
  const initials = ((u.firstName[0] ?? "") + (u.lastName[0] ?? "")).toUpperCase() || "Я";
  const pathCounts = PATH_STEPS.map((s) => ({
    ...s,
    n: apps.filter((a) => {
      const o = bySlug.get(a.slug);
      return o && o.directions.some((d) => (s.dirs as readonly string[]).includes(d));
    }).length,
  }));

  const row = "flex items-center gap-4 px-5 py-3.5 hover:bg-paper";
  const more = "text-sm font-semibold text-graphite underline underline-offset-4 hover:text-ink";
  return (
    <div className="grid items-start gap-5 md:mt-6 lg:mt-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-5">
        <div className="surface">
          <ProfileHeader avatar={u.hasAvatar ? `/api/avatar/${u.id}?v=${u.avatarVersion}` : null} initials={initials} name={`${u.firstName} ${u.lastName}`.trim()} username={u.username} bio={u.bio}
            interests={getDirections().filter((d) => u.interests.includes(d.slug))}
            meta={
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                {self && <span><b className="text-ink">{Number(self.followers)}</b> підписників</span>}
                <Link href="/zberezhene" className="hover:underline"><b className="text-ink">{saved.length}</b> збережено</Link>
                <Link href="/kabinet/zayavky" className="hover:underline"><b className="text-ink">{apps.length}</b> у трекері</Link>
              </p>
            }
            actions={
              <div className="flex flex-wrap gap-2">
                {u.username ? <Link href={`/kabinet/liudy/${u.username}`} className="app-btn app-btn-dark">Мої дописи</Link> : <Link href="/kabinet/spilnota" className="app-btn app-btn-lime">Обрати юзернейм</Link>}
                <Link href="/kabinet/profil" className="app-btn"><IconGear className="size-5" /> Налаштування</Link>
                {u.role === "admin" && <Link href="/admin" className="app-btn">Адмінка</Link>}
              </div>
            } />
          {!u.username && <p className="border-t border-line bg-lime/25 px-5 py-3.5 text-[0.95rem] md:px-7">З юзернеймом можна писати дописи, шукати команду й листуватися.</p>}
          {pct < 100 && (
            <Link href="/kabinet/profil" className="flex items-center gap-4 border-t border-line px-5 py-3.5 text-[0.95rem] hover:bg-paper md:px-7">
              <span className="flex-1"><b>Профіль заповнено на {pct}%.</b> Додай решту — підбірка стане точнішою.</span>
              <IconArrow className="size-5 shrink-0" />
            </Link>
          )}
        </div>

        <section aria-labelledby="recs-title" className="surface">
          <div className="flex items-baseline justify-between gap-3 px-5 pb-2 pt-5 md:px-7">
            <h2 id="recs-title" className="text-xl">Для тебе</h2>
            <Link href="/mozhlyvosti" className={more}>Весь каталог</Link>
          </div>
          <p className="px-5 pb-3 text-sm text-graphite md:px-7">{age !== null ? `Підходить для віку ${pluralYears(age)}` : "Підбірка"}{u.interests.length ? " і твоїх інтересів" : ""}.</p>
          {recs.length === 0 ? (
            <p className="border-t border-line px-5 py-6 md:px-7">Поки нічого нового — ти вже все зберіг(-ла)!</p>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {recs.map((o) => (
                <li key={o.slug} className="relative flex items-start gap-3 px-5 py-4 hover:bg-paper md:px-7">
                  <div className="min-w-0 flex-1">
                    <Link href={`/mozhlyvosti/${o.slug}`} className="font-bold after:absolute after:inset-0">{o.title}</Link>
                    <p className="mt-0.5 line-clamp-2 text-[0.95rem] text-graphite">{o.summary}</p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium"><IconCalendar className="size-4" /> {o.deadline ? `до ${formatDate(o.deadline)}` : STATUS_LABEL[getStatus(o, today)]}</p>
                  </div>
                  <span className="relative z-10"><SaveButton slug={o.slug} title={o.title} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="min-w-0 space-y-5">
        <section aria-labelledby="dl-title" className="surface">
          <h2 id="dl-title" className="px-5 pb-3 pt-5 text-xl">Найближчі дедлайни</h2>
          {deadlines.length === 0 ? (
            <p className="px-5 pb-5 text-[0.95rem] text-graphite">Збережи можливість із дедлайном — і вона з’явиться тут.</p>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {deadlines.map((o) => {
                const left = daysBetween(today, o.deadline!);
                return (
                  <li key={o.slug}>
                    <Link href={`/mozhlyvosti/${o.slug}`} className={row}>
                      <span className={`grid size-14 shrink-0 place-content-center rounded-2xl text-center ${left <= 14 ? "bg-ember" : "bg-lime"}`}>
                        <span className="font-display text-xl font-black italic leading-none">{left}</span>
                        <span className="text-[0.7rem] font-semibold leading-tight">{pluralDays(left).replace(/^\S+ /, "")}</span>
                      </span>
                      <span className="min-w-0"><b className="line-clamp-2 leading-snug">{o.title}</b><span className="text-sm text-graphite">до {formatDate(o.deadline!)}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="apps-title" className="surface">
          <div className="flex items-baseline justify-between gap-3 px-5 pb-3 pt-5">
            <h2 id="apps-title" className="text-xl">Мої заявки</h2>
            {apps.length > 0 && <Link href="/kabinet/zayavky" className={more}>Усі</Link>}
          </div>
          {apps.length === 0 ? (
            <p className="px-5 pb-5 text-[0.95rem] text-graphite">Натисни «Додати в трекер» на сторінці можливості, щоб стежити за поданням.</p>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {apps.slice(0, 4).map((a) => {
                const o = bySlug.get(a.slug);
                return o && (
                  <li key={a.slug}>
                    <Link href="/kabinet/zayavky" className={row}>
                      <span className="min-w-0 flex-1"><b className="line-clamp-2 leading-snug">{o.title}</b><span className="text-sm text-graphite">Чекліст: {a.checklist.filter((c) => c.done).length}/{a.checklist.length}</span></span>
                      <span className="tag bg-paper">{APP_STATUSES[a.status]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {apps.length > 0 && (
            <ol aria-label="Мій шлях: заявок на кожному кроці" className="grid grid-cols-4 gap-1 border-t border-line px-5 py-4">
              {pathCounts.map((s) => (
                <li key={s.key} className="text-center text-xs font-medium">
                  <span aria-hidden className={`mb-1.5 block h-2 -skew-x-[16deg] ${s.n > 0 ? s.color : "bg-line"}`} />
                  {s.title} <span className="text-graphite">{s.n}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

export default function KabinetPage() {
  return <Suspense fallback={<Loading className="mt-8 h-96 rounded-3xl bg-white" />}><Dashboard /></Suspense>;
}
