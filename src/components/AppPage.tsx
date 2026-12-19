import Link from "next/link";
import { IconArrow } from "./icons";

/** Сторінка кабінету: невеликий заголовок і біла поверхня під ним. */
export function AppPage({ title, back, action, wide = false, bare = false, children }: {
  title: string; back?: { href: string; label: string }; action?: React.ReactNode; wide?: boolean; bare?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={`mx-auto w-full ${wide ? "" : "max-w-2xl"}`}>
      <div className="flex min-h-16 items-center gap-2 py-3 lg:min-h-20 lg:pt-8">
        {back && <Link href={back.href} aria-label={back.label} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><IconArrow className="size-5 rotate-180" /></Link>}
        <h1 className="min-w-0 flex-1 text-2xl md:text-3xl">{title}</h1>
        {action}
      </div>
      {bare ? children : <div className="surface">{children}</div>}
    </div>
  );
}

const TABS = [["/kabinet/profil", "Про мене"], ["/kabinet/spilnota", "Приватність"], ["/kabinet/dani", "Вхід і дані"]] as const;

/** Вкладки всередині поверхні: підкреслення, а не кнопки в рамках. */
export function LineTabs({ label, tabs, active }: { label: string; tabs: readonly (readonly [string, string])[]; active: string }) {
  return (
    <nav aria-label={label} className="flex border-b border-line">
      {tabs.map(([href, t]) => (
        <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
          className={`grid min-h-13 flex-1 place-items-center border-b-2 px-2 text-center text-[0.95rem] leading-tight ${active === href ? "border-ink font-bold" : "border-transparent font-medium text-graphite hover:text-ink"}`}>
          {t}
        </Link>
      ))}
    </nav>
  );
}

export function SettingsPage({ active, children }: { active: (typeof TABS)[number][0]; children: React.ReactNode }) {
  return <AppPage title="Налаштування"><LineTabs label="Налаштування" tabs={TABS} active={active} />{children}</AppPage>;
}

export const Loading = ({ className = "h-96" }: { className?: string }) => <div className={`animate-pulse bg-paper ${className}`} />;

export function Empty({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-display text-xl font-black italic">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-sm text-graphite">{text}</p>}
      {children && <div className="mt-5 flex justify-center">{children}</div>}
    </div>
  );
}
