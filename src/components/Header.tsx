"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { IS_STATIC } from "@/lib/site";
import { Logo } from "./Logo";
import { AccountButton } from "./AccountButton";
import { IconBookmark, IconClose, IconHeart, IconMenu } from "./icons";
import { useHydrated, useSaved } from "@/lib/client-hooks";

const NAV = [
  { href: "/mozhlyvosti", label: "Можливості" },
  { href: "/napriamy", label: "Напрями" },
  { href: "/gaidy", label: "Гайди" },
  { href: "/pro-proekt", label: "Про проєкт" },
];

function SavedCount() {
  const saved = useSaved();
  const hydrated = useHydrated();
  if (!hydrated || saved.length === 0) return null;
  return (
    <span className="ml-1 inline-grid min-w-5 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-lime" aria-label={`${saved.length} збережено`}>
      {saved.length}
    </span>
  );
}

function NavLinks({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  const pathname = usePathname();
  return <NavList active={pathname} onNavigate={onNavigate} mobile={mobile} />;
}

function NavList({ active, onNavigate, mobile }: { active: string | null; onNavigate?: () => void; mobile?: boolean }) {
  const isActive = (href: string) => !!active && (active === href || active.startsWith(href + "/"));
  const linkCls = mobile
    ? "block py-3 font-display text-3xl font-black italic"
    : "relative px-3 py-2 font-bold";
  return (
    <ul className={mobile ? "flex flex-col" : "flex items-center gap-1"}>
      {NAV.map((n) => (
        <li key={n.href}>
          <Link
            href={n.href}
            onClick={onNavigate}
            aria-current={isActive(n.href) ? "page" : undefined}
            className={`${linkCls} group`}
          >
            <span className={`relative z-10 ${!mobile && isActive(n.href) ? "" : ""}`}>{n.label}</span>
            {!mobile && (
              <span
                aria-hidden
                className={`absolute inset-x-1 bottom-1.5 -z-0 h-3 -skew-x-12 bg-lime transition-transform duration-200 ${isActive(n.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"} origin-left`}
              />
            )}
            {mobile && isActive(n.href) && <span className="ml-2 align-middle text-base not-italic">●</span>}
          </Link>
        </li>
      ))}
      <li>
        <Link
          href="/zberezhene"
          onClick={onNavigate}
          aria-current={isActive("/zberezhene") ? "page" : undefined}
          className={`${linkCls} group inline-flex items-center`}
        >
          {!mobile && <IconBookmark className="mr-1 size-4" />}
          <span className="relative z-10">Збережене</span>
          <SavedCount />
          {!mobile && (
            <span
              aria-hidden
              className={`absolute inset-x-1 bottom-1.5 h-3 -skew-x-12 bg-lime transition-transform duration-200 ${isActive("/zberezhene") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"} origin-left`}
            />
          )}
        </Link>
      </li>
    </ul>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:bg-lime focus:px-4 focus:py-2 focus:font-bold"
      >
        Перейти до змісту
      </a>
      <div className="container-page flex h-16 items-center justify-between gap-3 md:h-[4.5rem]">
        <Link href="/" className="shrink-0" aria-label="WE МОЛОДЬ — на головну">
          <Logo width={104} priority className="logo-light h-auto w-[92px] md:w-[104px]" />
          {!IS_STATIC && <Logo dark width={104} className="logo-dark h-auto w-[92px] md:w-[104px]" />}
        </Link>

        <nav aria-label="Головне меню" className="hidden lg:block">
          <Suspense fallback={<NavList active={null} />}>
            <NavLinks />
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/pidtrymka"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-flamingo px-3.5 py-1.5 text-sm font-bold transition-transform hover:-rotate-2 md:px-4 md:text-base"
          >
            <IconHeart className="size-4" />
            <span>
              <span className="hidden sm:inline">Потрібна </span>
              <span className="sm:hidden">Допомога</span>
              <span className="hidden sm:inline">допомога</span>
              <span className="sr-only"> — контакти підтримки</span>
            </span>
          </Link>
          <span className="hidden lg:inline-flex">
            {!IS_STATIC && <AccountButton />}
          </span>
          <button
            ref={btnRef}
            type="button"
            className="grid size-11 place-items-center rounded-full border-2 border-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Закрити меню" : "Відкрити меню"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto border-t-2 border-ink bg-lime lg:hidden"
      >
        <nav aria-label="Мобільне меню" className="container-page py-6">
          <Suspense fallback={<NavList active={null} mobile />}>
            <NavLinks mobile onNavigate={() => setOpen(false)} />
          </Suspense>
          {!IS_STATIC && <AccountButton mobile onNavigate={() => setOpen(false)} />}
          <p className="mt-8 max-w-xs text-base">
            Від першого кроку до власного результату. Каталог працює й без акаунта.
          </p>
        </nav>
      </div>
    </header>
  );
}
