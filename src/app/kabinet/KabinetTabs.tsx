"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useUnread, type Unread } from "@/lib/client-hooks";

const TABS = [
  { href: "/kabinet", label: "Огляд" },
  { href: "/kabinet/stichka", label: "Стрічка" },
  { href: "/kabinet/povidomlennia", label: "Повідомлення", badge: "messages" },
  { href: "/kabinet/aktyvnist", label: "Активність", badge: "activity" },
  { href: "/kabinet/zayavky", label: "Мої заявки" },
  { href: "/kabinet/profil", label: "Профіль" },
  { href: "/kabinet/dani", label: "Безпека й дані" },
] satisfies { href: string; label: string; badge?: keyof Unread }[];

export function KabinetTabs() {
  const path = usePathname();
  const unread = useUnread();
  if (path === "/kabinet/start") return null;
  return <TabList active={path} unread={unread} />;
}

export function TabList({ active, unread }: { active: string | null; unread?: Unread }) {
  const nav = useRef<HTMLElement>(null);
  // на телефоні вкладки не вміщаються: показуємо активну, сторінку не рухаємо
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (nav.current && el) nav.current.scrollLeft += el.getBoundingClientRect().left - nav.current.getBoundingClientRect().left - (nav.current.clientWidth - el.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={nav} aria-label="Розділи кабінету" className="relative -mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex w-max gap-2 py-1">
        {TABS.map((t) => {
          const on = active === t.href || (t.href !== "/kabinet" && Boolean(active?.startsWith(t.href + "/")));
          const n = ("badge" in t && t.badge && unread?.[t.badge]) || 0;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border-2 border-ink px-4 font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white hover:bg-lime"}`}
              >
                {t.label}
                {n > 0 && <span className="ml-2 grid min-w-6 place-items-center rounded-full border-2 border-ink bg-flamingo px-1 text-xs text-ink"><span className="sr-only">нових: </span>{n > 99 ? "99+" : n}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
