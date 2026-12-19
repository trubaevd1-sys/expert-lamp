import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getApplications, getSaved } from "@/server/account";
import { findMember, getTeamsFor, getUnread } from "@/server/community";
import { getDirections, getOpportunities } from "@/lib/data";
import { ageOn } from "@/lib/age";
import { getStatus, todayKyiv, daysBetween, STATUS_LABEL } from "@/lib/status";
import { recommend } from "@/lib/recommend";
import { formatDate, plural, pluralDays, pluralYears } from "@/lib/format";
import { Loading } from "@/components/AppPage";
import { Avatar } from "@/components/Avatar";
import { ProfileHeader } from "@/components/community/ProfileHeader";
import { SaveButton } from "@/components/SaveButton";
import { IconArrow, IconBookmark, IconCalendar, IconCamera, IconChat, IconCheck, IconGear, IconTasks, IconUser } from "@/components/icons";

export const metadata: Metadata = { title: "Мій профіль" };

async function Dashboard() {
  const u = await requireUserPage();
  const today = todayKyiv(new Date());
  const age = u.birthDate ? ageOn(u.birthDate, today) : null;
  const [opps, saved, apps, self, unread] = await Promise.all([getOpportunities(), getSaved(u.id), getApplications(u.id), u.username ? findMember(u.id, u.username) : undefined, getUnread(u.id)]);
  const bySlug = new Map(opps.map((o) => [o.slug, o]));
  const mine = [...new Set([...saved, ...apps.map((a) => a.slug)])].map((s) => bySlug.get(s)).filter((o) => !!o);

  const deadlines = mine
    .filter((o) => o.deadline && ["open", "closing"].includes(getStatus(o, today)))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
    .slice(0, 4);
  const teams = u.username ? await getTeamsFor(u.id, mine.map((o) => o.slug)) : [];
  const recs = recommend(opps, { age, interests: u.interests, exclude: mine.map((o) => o.slug), today });

  const initials = ((u.firstName[0] ?? "") + (u.lastName[0] ?? "")).toUpperCase() || "Я";
  const active = apps.filter((a) => ["planned", "preparing", "submitted", "waiting"].includes(a.status));
  const soon = deadlines[0];
  const todo = active.filter((a) => ["planned", "preparing"].includes(a.status)).map((a) => ({ o: bySlug.get(a.slug), item: a.checklist.find((c) => !c.done) })).find((x) => x.o && x.item);
  const left = (o: { deadline?: string | null }) => daysBetween(today, o.deadline!);

  // Один зрозумілий наступний крок замість списку порад
  const step = soon && left(soon) <= 14
    ? { text: `${soon.title}: ${left(soon) === 0 ? "дедлайн сьогодні" : `до дедлайну ${pluralDays(left(soon))}`}`, cta: "Відкрити", href: `/mozhlyvosti/${soon.slug}` }
    : !u.username ? { text: "Обери юзернейм — і зможеш писати дописи, шукати команду й листуватися", cta: "Обрати", href: "/kabinet/spilnota" }
    : todo ? { text: `${todo.item!.text} — ${todo.o!.title}`, cta: "До заявки", href: "/kabinet/zayavky" }
    : u.interests.length === 0 ? { text: "Познач, що тобі цікаво, — підберемо можливості точніше", cta: "Позначити", href: "/kabinet/profil#interesy" }
    : apps.length === 0 ? { text: "Знайди можливість і додай її в трекер", cta: "До каталогу", href: "/mozhlyvosti" }
    : { text: "Розкажи, над чим працюєш, або знайди команду", cta: "Написати допис", href: "/kabinet/stichka" };

  const tiles = [
    { href: soon ? `/mozhlyvosti/${soon.slug}` : "/mozhlyvosti", icon: IconCalendar, color: "bg-sky", value: soon ? pluralDays(left(soon)) : 0, label: soon ? `до: ${soon.title}` : "дедлайнів попереду" },
    { href: "/kabinet/zayavky", icon: IconTasks, color: "bg-ember", value: active.length, label: plural(active.length, "заявка", "заявки", "заявок") + " у роботі" },
    { href: "/kabinet/povidomlennia", icon: IconChat, color: "bg-flamingo", value: unread.messages, label: plural(unread.messages, "нова розмова", "нові розмови", "нових розмов") },
  ];
  const start = [
    { done: Boolean(u.username), href: "/kabinet/spilnota", title: "Обери юзернейм", text: "Щоб писати дописи й знайти команду" },
    { done: u.interests.length > 0, href: "/kabinet/profil#interesy", title: "Познач, що тобі цікаво", text: "Підбірка стане точнішою" },
    { done: mine.length > 0, href: "/mozhlyvosti", title: "Збережи першу можливість", text: "Дедлайн з’явиться тут сам" },
  ];
  const isNew = mine.length === 0; // поки нічого не збережено, замість нулів показуємо, з чого почати
  const sent = apps.some((a) => ["submitted", "waiting", "accepted", "rejected"].includes(a.status));
  const badges = [
    { on: u.hasAvatar, icon: IconCamera, label: "Додано фото", color: "bg-sky" },
    { on: Boolean(u.username), icon: IconUser, label: "Є юзернейм", color: "bg-lime" },
    { on: saved.length > 0, icon: IconBookmark, label: "Перше збережене", color: "bg-flamingo" },
    { on: apps.length > 0, icon: IconTasks, label: "Перша в трекері", color: "bg-ember" },
    { on: sent, icon: IconCheck, label: "Заявку подано", color: "bg-lime" },
    { on: Number(self?.posts) > 0, icon: IconChat, label: "Перший допис", color: "bg-sky" },
  ];

  const more = "text-sm font-semibold text-graphite underline underline-offset-4 hover:text-ink";
  return (
    <div className="grid items-start gap-5 md:mt-6 lg:mt-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-5">
        <div className="surface">
          <ProfileHeader cover={u.cover} avatar={u.hasAvatar ? `/api/avatar/${u.id}?v=${u.avatarVersion}` : null} initials={initials} name={`${u.firstName} ${u.lastName}`.trim()} username={u.username} bio={u.bio}
            interests={getDirections().filter((d) => u.interests.includes(d.slug)).map((d) => d.title)} skills={u.skills}
            meta={
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                {self && <span><b className="text-ink">{Number(self.followers)}</b> {plural(Number(self.followers), "підписник", "підписники", "підписників")}</span>}
                {self && <span><b className="text-ink">{Number(self.posts)}</b> {plural(Number(self.posts), "допис", "дописи", "дописів")}</span>}
                {!isNew && <Link href="/zberezhene" className="hover:underline"><b className="text-ink">{saved.length}</b> збережено</Link>}
              </p>
            }
            actions={
              <div className="flex flex-wrap gap-2">
                {u.username && <Link href={`/kabinet/liudy/${u.username}`} className="app-btn app-btn-dark">Мої дописи</Link>}
                <Link href="/kabinet/profil" className="app-btn"><IconGear className="size-5" /> Налаштування</Link>
                {u.role === "admin" && <Link href="/admin" className="app-btn">Адмінка</Link>}
              </div>
            } />
        </div>

        {isNew ? (
          <section aria-labelledby="start-title" className="bg-lime px-5 py-6 max-md:-mx-5 md:rounded-3xl md:px-7">
            <h2 id="start-title" className="text-2xl">Почни звідси</h2>
            <ol className="mt-4 space-y-2">
              {start.map((x, n) => (
                <li key={x.title}>
                  <Link href={x.href} className="group flex min-h-16 items-center gap-3.5 rounded-2xl bg-white/60 px-4 py-3 hover:bg-white">
                    <span aria-hidden className={`grid size-9 shrink-0 -skew-x-6 place-items-center rounded-xl font-display font-black italic ${x.done ? "bg-ink text-white" : "border-2 border-ink"}`}>{x.done ? <IconCheck className="size-5" /> : n + 1}</span>
                    <span className="min-w-0 flex-1"><b className={`block leading-snug ${x.done ? "line-through" : ""}`}>{x.title}{x.done && <span className="sr-only"> — зроблено</span>}</b>{!x.done && <span className="text-sm">{x.text}</span>}</span>
                    {!x.done && <IconArrow className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          <>
        <Link href={step.href} className="group mx-0 flex items-center gap-4 bg-lime px-5 py-5 max-md:-mx-5 md:rounded-3xl md:px-7">
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Наступний крок</span><b className="mt-0.5 block text-lg leading-snug [overflow-wrap:anywhere]">{step.text}</b></span>
          <span className="flex shrink-0 items-center gap-2 font-bold"><span className="max-sm:sr-only">{step.cta}</span><IconArrow className="size-6 transition-transform group-hover:translate-x-1" /></span>
        </Link>

        <ul className="grid grid-cols-3 gap-2.5 md:gap-4" aria-label="Коротко про твої справи">
          {tiles.map((t) => (
            <li key={t.label}>
              <Link href={t.href} className="flex h-full flex-col rounded-3xl border border-line bg-white p-3.5 transition-colors hover:bg-paper md:p-5">
                <span className={`grid size-10 place-items-center rounded-2xl ${t.color}`}><t.icon className="size-5" /></span>
                <b className="mt-3 block text-xl leading-tight md:text-2xl">{t.value}</b>
                <span className="line-clamp-2 text-sm leading-snug text-graphite">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
          </>
        )}

        <section aria-labelledby="recs-title" className="surface">
          <div className="flex items-baseline justify-between gap-3 px-5 pb-2 pt-5 md:px-7">
            <h2 id="recs-title" className="text-xl">Для тебе</h2>
            <Link href="/mozhlyvosti" className={more}>Весь каталог</Link>
          </div>
          <p className="px-5 pb-3 text-sm text-graphite md:px-7">{age !== null ? `Підходить для віку ${pluralYears(age)}` : "Підбірка"}{u.interests.length ? " і твоїх інтересів" : ""}.</p>
          {recs.length === 0 ? (
            <p className="border-t border-line px-5 py-6 md:px-7">Поки нічого нового: усе цікаве вже збережено!</p>
          ) : (
            <ul className="pb-2">
              {recs.slice(0, 5).map((o) => (
                <li key={o.slug} className="relative flex items-center gap-3 px-5 py-3 hover:bg-paper md:px-7">
                  <div className="min-w-0 flex-1">
                    <Link href={`/mozhlyvosti/${o.slug}`} className="font-bold after:absolute after:inset-0">{o.title}</Link>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-graphite"><IconCalendar className="size-4" /> {o.deadline ? `до ${formatDate(o.deadline)}` : STATUS_LABEL[getStatus(o, today)]}</p>
                  </div>
                  <span className="relative z-10"><SaveButton slug={o.slug} title={o.title} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="min-w-0 space-y-5">
        {teams.length > 0 && (
          <section aria-labelledby="teams-title" className="surface">
            <div className="flex items-baseline justify-between gap-3 px-5 pb-2 pt-5">
              <h2 id="teams-title" className="text-xl">Шукають команду</h2>
              <Link href="/kabinet/stichka?v=komandy" className={more}>Усі</Link>
            </div>
            <ul className="pb-2">
              {teams.map((t) => (
                <li key={t.id}>
                  <Link href={`/kabinet/stichka/${t.id}`} className="flex gap-3 px-5 py-3 hover:bg-paper">
                    <Avatar src={t.author!.avatar} initials={t.author!.initials} size={40} />
                    <span className="min-w-0"><span className="line-clamp-2 font-semibold leading-snug [overflow-wrap:anywhere]">{t.text}</span>
                      <span className="mt-0.5 block text-sm text-graphite">{t.roles.some((r) => u.skills.includes(r)) ? "Потрібні твої навички" : t.opp ? `Для «${t.opp.title}»` : t.author!.username}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="badges-title" className="surface p-5">
          <h2 id="badges-title" className="text-xl">Досягнення</h2>
          <p className="mt-1 text-sm text-graphite">{badges.filter((b) => b.on).length} з {badges.length}. Бачиш лише ти.</p>
          <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4">
            {badges.map((b) => (
              <li key={b.label} className="text-center text-xs font-medium leading-tight">
                <span className={`mx-auto mb-2 grid size-14 -skew-x-6 place-items-center rounded-2xl ${b.on ? b.color : "border border-dashed border-edge text-graphite"}`}><b.icon className="size-6 skew-x-6" /></span>
                <span className={b.on ? "" : "text-graphite"}>{b.label}<span className="sr-only">{b.on ? ": отримано" : ": ще ні"}</span></span>
              </li>
            ))}
          </ul>
        </section>

        {deadlines.length > 1 && (
          <section aria-labelledby="dl-title" className="surface">
            <h2 id="dl-title" className="px-5 pb-2 pt-5 text-xl">Далі в календарі</h2>
            <ul className="pb-2">
              {deadlines.slice(1).map((o) => (
                <li key={o.slug}>
                  <Link href={`/mozhlyvosti/${o.slug}`} className="block px-5 py-3 hover:bg-paper"><b className="line-clamp-2 leading-snug">{o.title}</b><span className="text-sm text-graphite">до {formatDate(o.deadline!)} · {pluralDays(left(o))}</span></Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export default function KabinetPage() {
  return <Suspense fallback={<Loading className="mt-8 h-96 rounded-3xl bg-white" />}><Dashboard /></Suspense>;
}
