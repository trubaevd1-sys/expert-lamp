"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/kabinet", label: "Огляд" },
  { href: "/kabinet/zayavky", label: "Мої заявки" },
  { href: "/kabinet/profil", label: "Профіль" },
  { href: "/kabinet/dani", label: "Безпека й дані" },
];

export function KabinetTabs() {
  const path = usePathname();
  if (path === "/kabinet/start") return null;
  return <TabList active={path} />;
}

export function TabList({ active }: { active: string | null }) {
  return (
    <nav aria-label="Розділи кабінету" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex w-max gap-2 py-1">
        {TABS.map((t) => {
          const on = active === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border-2 border-ink px-4 font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white hover:bg-lime"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
