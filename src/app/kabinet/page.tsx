import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getApplications, getSaved, APP_STATUSES } from "@/server/account";
import { getOpportunities } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { ageOn } from "@/lib/age";
import { getStatus, todayKyiv, daysBetween, STATUS_LABEL } from "@/lib/status";
import { recommend, PATH_STEPS } from "@/lib/recommend";
import { formatDate, pluralDays, pluralYears } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { OpportunityCard } from "@/components/OpportunityCard";
import { IconArrow, IconCalendar, IconSpark } from "@/components/icons";

export const metadata: Metadata = { title: "Огляд" };

async function Dashboard() {
  const u = await requireUserPage();
  const today = todayKyiv(new Date());
  const age = u.birthDate ? ageOn(u.birthDate, today) : null;
  const [opps, saved, apps] = await Promise.all([getOpportunities(), getSaved(u.id), getApplications(u.id)]);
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
  const submitted = apps.filter((a) => ["submitted", "waiting", "accepted", "rejected"].includes(a.status)).length;

  return (
    <>
      {/* Привітання */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-ink bg-lime p-5 md:p-8">
        <div aria-hidden className="dots absolute inset-y-0 right-0 w-1/2 opacity-40" />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar src={u.hasAvatar ? `/api/avatar/${u.id}?v=${u.avatarVersion}` : null} initials={initials} size={88} className="bg-white shadow-[4px_4px_0_#0A0A0A]" />
          <div className="min-w-0">
            <h1 className="text-[clamp(2.2rem,6vw,3.6rem)] leading-none">Привіт, {u.firstName}!</h1>
            <p className="mt-2 font-semibold">
              {u.username && <><Link href={`/kabinet/liudy/${u.username}`} className="link-underline break-all">@{u.username}</Link> · </>}
              {age !== null && <>{pluralYears(age)}</>}
              {u.region && <> · {u.region}</>}
              {u.role === "admin" && <> · <Link href="/admin" className="link-underline">адмінка</Link></>}
            </p>
          </div>
        </div>
        <dl className="relative mt-6 grid grid-cols-3 gap-2 sm:max-w-lg">
          {[
            ["Збережено", saved.length],
            ["У трекері", apps.length],
            ["Подано", submitted],
          ].map(([l, n]) => (
            <div key={l} className="rounded-2xl border-2 border-ink bg-white p-2.5 sm:p-3">
              <dt className="text-[11px] font-bold text-graphite sm:text-sm">{l}</dt>
              <dd className="font-display text-3xl font-black italic">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {!u.username && (
        <Link href="/kabinet/spilnota" className="group mt-5 flex items-center gap-4 rounded-2xl border-2 border-ink bg-flamingo p-4">
          <span className="flex-1"><b className="block text-lg">Обери юзернейм і приєднуйся до спільноти</b>Дописи, пошук команди й особисті повідомлення.</span>
          <IconArrow className="size-6 transition-transform group-hover:translate-x-1" />
        </Link>
      )}

      {pct < 100 && (
        <Link href="/kabinet/profil" className="group mt-5 flex items-center gap-4 rounded-2xl border-2 border-ink bg-white p-4 hover:bg-paper">
          <div className="flex-1">
            <p className="font-bold">Профіль заповнено на {pct}%</p>
            <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-paper" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Заповненість профілю">
              <div className="h-full -skew-x-12 bg-ember" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-graphite">Додай інтереси й фото — підбірка стане точнішою.</p>
          </div>
          <IconArrow className="size-6 transition-transform group-hover:translate-x-1" />
        </Link>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        {/* Дедлайни */}
        <section aria-labelledby="dl-title" className="rounded-3xl border-2 border-ink bg-white p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="dl-title" className="text-2xl">Мої дедлайни</h2>
            <Link href="/kabinet/zayavky" className="link-underline text-sm font-bold">Усі заявки</Link>
          </div>
          {deadlines.length === 0 ? (
            <p className="mt-4 text-graphite">
              Тут з’являться дедлайни збережених і відстежуваних можливостей.{" "}
              <Link href="/mozhlyvosti" className="link-underline font-semibold text-ink">Знайти можливість</Link>
            </p>
          ) : (
            <ul className="mt-4 divide-y-2 divide-ink/10">
              {deadlines.map((o) => {
                const left = daysBetween(today, o.deadline!);
                return (
                  <li key={o.slug} className="flex items-center gap-4 py-3">
                    <span className={`grid w-16 shrink-0 place-items-center rounded-xl border-2 border-ink py-1 text-center ${left <= 14 ? "bg-ember" : "bg-paper"}`}>
                      <span className="font-display text-2xl font-black italic leading-none">{left}</span>
                      <span className="text-[11px] font-bold">{pluralDays(left).replace(/^\S+ /, "")}</span>
                    </span>
                    <div className="min-w-0">
                      <Link href={`/mozhlyvosti/${o.slug}`} className="link-underline font-bold">{o.title}</Link>
                      <p className="flex items-center gap-1 text-sm text-graphite"><IconCalendar className="size-4" /> до {formatDate(o.deadline!)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Мій шлях */}
        <section aria-labelledby="path-title" className="rounded-3xl border-2 border-ink bg-ink p-5 text-white on-dark md:p-6">
          <h2 id="path-title" className="text-2xl">Мій шлях</h2>
          <p className="mt-1 text-sm text-white/70">Скільки можливостей у трекері на кожному кроці.</p>
          <ol className="mt-4 space-y-2">
            {pathCounts.map((s, i) => (
              <li key={s.key} className="flex items-center gap-3">
                <span className={`grid size-10 shrink-0 -skew-x-12 place-items-center border-2 border-white font-display font-black italic text-ink ${s.n > 0 ? s.color : "bg-white/10 text-white"}`}>
                  <span className="skew-x-12">{String(i + 1).padStart(2, "0")}</span>
                </span>
                <span className="flex-1 font-bold">{s.title}</span>
                <span className="font-display text-xl font-black italic">{s.n}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Трекер коротко */}
      {apps.length > 0 && (
        <section aria-labelledby="apps-title" className="mt-8">
          <h2 id="apps-title" className="text-2xl">Останні в трекері</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {apps.slice(0, 4).map((a) => {
              const o = bySlug.get(a.slug);
              if (!o) return null;
              const done = a.checklist.filter((c) => c.done).length;
              return (
                <li key={a.slug}>
                  <Link href="/kabinet/zayavky" className="block rounded-2xl border-2 border-ink bg-white p-4 hover:shadow-[5px_5px_0_#0A0A0A]">
                    <span className="tag bg-lime">{APP_STATUSES[a.status]}</span>
                    <p className="mt-2 font-bold">{o.title}</p>
                    <p className="text-sm text-graphite">Чекліст: {done}/{a.checklist.length} · {STATUS_LABEL[getStatus(o, today)]}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Підбірка */}
      <section aria-labelledby="recs-title" className="mt-10">
        <h2 id="recs-title" className="flex items-center gap-2 text-[clamp(1.8rem,5vw,2.6rem)]">
          <IconSpark className="size-7" /> <span><span className="mark">Для тебе</span></span>
        </h2>
        <p className="mt-2 text-graphite">
          {age !== null ? `Підходить для віку ${pluralYears(age)}` : "Підбірка"}
          {u.interests.length ? " і твоїх інтересів" : ""}. Завершені не показуємо.
        </p>
        {recs.length === 0 ? (
          <p className="mt-4">Поки нічого нового — ти вже все зберіг(-ла)! <Link href="/mozhlyvosti" className="link-underline font-bold">Весь каталог</Link></p>
        ) : (
          <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {recs.map((o) => <li key={o.slug}><OpportunityCard o={toCard(o)} /></li>)}
          </ul>
        )}
      </section>
    </>
  );
}

export default function KabinetPage() {
  return (
    <div className="container-page pt-8 md:pt-10">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl border-2 border-ink/10 bg-white" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
