"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Огляд" },
  { href: "/admin/mozhlyvosti", label: "Можливості" },
  { href: "/admin/zvernennia", label: "Звернення" },
  { href: "/admin/moderatsiia", label: "Модерація" },
  { href: "/admin/korystuvachi", label: "Користувачі" },
  { href: "/admin/zhurnal", label: "Журнал" },
];

export function AdminNav() {
  const path = usePathname();
  return <AdminTabs active={path} />;
}

export function AdminTabs({ active }: { active: string | null }) {
  const isOn = (h: string) => !!active && (h === "/admin" ? active === h : active.startsWith(h));
  return (
    <nav aria-label="Адмінка" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex w-max gap-2 py-1">
        {TABS.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={isOn(t.href) ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border-2 border-white px-4 font-bold ${isOn(t.href) ? "bg-lime text-ink" : "text-white hover:bg-white/10"}`}>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
