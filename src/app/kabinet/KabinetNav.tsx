"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUnread, type Unread } from "@/lib/client-hooks";
import { IconChat, IconFeed, IconGear, IconHeart, IconSearch, IconTasks, IconUser } from "@/components/icons";

type Item = { href: string; label: string; short?: string; icon: typeof IconUser; badge?: keyof Unread; also?: string[]; side?: boolean };
/** side — лише в бічному меню на комп'ютері; на телефоні ці розділи відкриваються кнопками на сторінках. */
const ITEMS: Item[] = [
  { href: "/kabinet/stichka", label: "Стрічка", icon: IconFeed },
  { href: "/kabinet/liudy", label: "Пошук людей", icon: IconSearch, side: true },
  { href: "/kabinet/povidomlennia", label: "Повідомлення", short: "Чати", icon: IconChat, badge: "messages" },
  { href: "/kabinet/aktyvnist", label: "Активність", icon: IconHeart, badge: "activity" },
  { href: "/kabinet/zayavky", label: "Мої заявки", short: "Заявки", icon: IconTasks },
  { href: "/kabinet", label: "Мій профіль", short: "Я", icon: IconUser },
  { href: "/kabinet/profil", label: "Налаштування", icon: IconGear, side: true, also: ["/kabinet/spilnota", "/kabinet/dani"] },
];

export function KabinetNav() {
  const path = usePathname();
  const unread = useUnread();
  if (path === "/kabinet/start") return null;
  return <NavView active={path} unread={unread} />;
}

function Badge({ n, className = "" }: { n: number; className?: string }) {
  if (!n) return null;
  return <span className={`relative grid min-w-5 place-items-center rounded-full bg-ember px-1 text-xs font-bold leading-5 text-ink ${className}`}><span className="sr-only">нових: </span>{n > 99 ? "99+" : n}</span>;
}

export function NavView({ active, unread }: { active: string | null; unread?: Unread }) {
  const isOn = (t: Item) => active === t.href || (t.href !== "/kabinet" && !!active?.startsWith(t.href + "/")) || !!(active && t.also?.includes(active));
  const count = (t: Item) => (t.badge && unread?.[t.badge]) || 0;
  return (
    <>
      <nav aria-label="Розділи кабінету" className="sticky top-[4.5rem] hidden h-fit w-56 shrink-0 py-8 lg:block">
        <ul className="space-y-1">
          {ITEMS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} aria-current={isOn(t) ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 transition-colors ${isOn(t) ? "bg-lime font-bold" : "font-medium hover:bg-ink/5"}`}>
                <t.icon className="size-6 shrink-0" /> <span>{t.label}</span> <Badge n={count(t)} className="ml-auto" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 flex flex-wrap gap-x-3 gap-y-1 px-4 text-sm text-graphite">
          <Link href="/umovy" className="hover:underline">Умови</Link>
          <Link href="/pryvatnist" className="hover:underline">Конфіденційність</Link>
        </p>
      </nav>
      <nav aria-label="Розділи кабінету" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {ITEMS.filter((t) => !t.side).map((t) => (
            <li key={t.href}>
              <Link href={t.href} aria-label={t.short && `${t.label}${count(t) ? `, нових: ${count(t)}` : ""}`} aria-current={isOn(t) ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[0.7rem] ${isOn(t) ? "font-bold" : "font-medium text-graphite"}`}>
                <span className={`relative grid h-8 w-12 place-items-center rounded-full ${isOn(t) ? "bg-lime text-ink" : ""}`}>
                  <t.icon className="size-6" />
                  <span className="absolute -top-1 left-7"><Badge n={count(t)} /></span>
                </span>
                {t.short ?? t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
