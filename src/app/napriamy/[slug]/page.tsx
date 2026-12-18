import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDirection, getDirections, getOpportunitiesByDirection } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { BG } from "@/lib/colors";
import { DirectionStatus } from "@/components/DirectionTile";
import { OpportunityCard } from "@/components/OpportunityCard";
import { IconArrow, IconCheck, IconClock, IconExternal } from "@/components/icons";
import { HOTLINES } from "@/lib/support";

export function generateStaticParams() {
  return getDirections().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/napriamy/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = getDirection(slug);
  if (!d) return { title: "Не знайдено" };
  return {
    title: d.title,
    description: `${d.lead} Статус: ${d.statusText}.`,
    alternates: { canonical: `/napriamy/${d.slug}` },
  };
}

export default async function DirectionPage({ params }: PageProps<"/napriamy/[slug]">) {
  const { slug } = await params;
  const d = getDirection(slug);
  if (!d) notFound();

  const all = getDirections();
  const idx = all.findIndex((x) => x.slug === d.slug);
  const prev = all[(idx + all.length - 1) % all.length];
  const next = all[(idx + 1) % all.length];
  const items = (await getOpportunitiesByDirection(d.slug)).map(toCard);
  const soon = d.status === "soon";

  return (
    <>
      <section className={`edge-skew relative overflow-hidden ${soon ? "bg-paper" : BG[d.color]} pt-8 md:pt-12`}>
        {soon && <div aria-hidden className="stripes absolute inset-0 text-ink/[0.06]" />}
        <span aria-hidden className="pointer-events-none absolute -right-4 top-2 font-display text-[11rem] font-black italic leading-none text-ink/10 md:text-[18rem]">
          {String(d.number).padStart(2, "0")}
        </span>
        <div className="container-page relative">
          <nav aria-label="Навігаційний ланцюжок" className="mb-6 text-sm font-semibold">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="underline-offset-4 hover:underline">Головна</Link></li>
              <li aria-hidden>/</li>
              <li><Link href="/napriamy" className="underline-offset-4 hover:underline">Напрями</Link></li>
            </ol>
          </nav>
          <p className="font-bold">Напрям {d.number} з 12</p>
          <h1 className="mt-2 max-w-4xl text-[clamp(2.5rem,8vw,5rem)]">{d.title}</h1>
          <div className="mt-5"><DirectionStatus d={d} className="text-base" /></div>
          <p className="mt-6 max-w-2xl text-lg md:text-xl">{d.lead}</p>
        </div>
      </section>

      <div className="container-page grid gap-6 py-12 md:grid-cols-2 md:py-16">
        <section aria-labelledby="works" className="rounded-2xl border-2 border-ink bg-white p-6">
          <h2 id="works" className="text-3xl">Що вже працює</h2>
          {d.works.length ? (
            <ul className="mt-5 space-y-3">
              {d.works.map((w) => (
                <li key={w} className="flex gap-3"><IconCheck className="mt-0.5 size-6 shrink-0 rounded-full bg-lime p-0.5" />{w}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-lg">
              Поки нічого. Цей напрям ще в розробці — і ми не показуємо те, чого немає.
            </p>
          )}
        </section>
        <section aria-labelledby="planned" className="rounded-2xl border-2 border-dashed border-ink bg-paper p-6">
          <h2 id="planned" className="text-3xl">Що тут буде</h2>
          <ul className="mt-5 space-y-3">
            {d.planned.map((w) => (
              <li key={w} className="flex gap-3"><IconClock className="mt-0.5 size-6 shrink-0" />{w}</li>
            ))}
          </ul>
          <p className="mt-5 text-sm font-semibold text-graphite">Терміни не обіцяємо — повідомимо, коли запуститься.</p>
        </section>
      </div>

      {d.slug === "pidtrymka" && (
        <section aria-labelledby="contacts" className="container-page pb-12">
          <h2 id="contacts" className="text-3xl md:text-4xl">Контакти допомоги</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {HOTLINES.map((h) => (
              <li key={h.name} className={`rounded-2xl border-2 border-ink ${BG[h.color]} p-5`}>
                <p className="font-bold">{h.name}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {h.phones.map((p) => (
                    <a key={p.tel} href={`tel:${p.tel}`} className="font-display text-3xl font-black italic underline-offset-4 hover:underline">{p.label}</a>
                  ))}
                </div>
                <p className="mt-2 text-sm">{h.schedule}</p>
              </li>
            ))}
          </ul>
          <Link href="/pidtrymka" className="btn-ghost mt-6">Усе про підтримку <IconArrow className="size-5" /></Link>
        </section>
      )}

      {d.materials.length > 0 && d.slug !== "pidtrymka" && (
        <section aria-labelledby="materials" className="container-page pb-12">
          <h2 id="materials" className="text-3xl md:text-4xl">Матеріали</h2>
          <ul className="mt-6 space-y-3">
            {d.materials.map((m) => (
              <li key={m.url}>
                <a href={m.url} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex items-center gap-2 font-bold">
                  {m.title} <IconExternal className="size-4" />
                </a>
                {m.note && <span className="ml-2 text-graphite">{m.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.length > 0 && (
        <section aria-labelledby="opps" className="bg-paper py-14">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="opps" className="text-3xl md:text-4xl">Можливості в цьому напрямі</h2>
              <Link href={`/mozhlyvosti?dir=${d.slug}`} className="btn-ghost">У каталозі <IconArrow className="size-5" /></Link>
            </div>
            <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {items.map((o) => <li key={o.slug}><OpportunityCard o={o} /></li>)}
            </ul>
          </div>
        </section>
      )}

      {soon && (
        <section className="container-page pb-14">
          <div className="flex flex-col items-start gap-5 rounded-2xl border-2 border-ink bg-lime p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <p className="font-display text-2xl font-black italic md:text-3xl">Поки чекаєш — глянь, що вже працює</p>
            <Link href="/mozhlyvosti" className="btn-primary">Знайти можливість</Link>
          </div>
        </section>
      )}

      <nav aria-label="Інші напрями" className="container-page grid grid-cols-2 gap-4 pb-16">
        <Link href={`/napriamy/${prev.slug}`} className="group rounded-2xl border-2 border-ink p-4 hover:bg-paper">
          <span className="text-sm font-semibold text-graphite">← Попередній</span>
          <span className="mt-1 block font-display text-base font-black italic leading-tight [overflow-wrap:anywhere] min-[400px]:text-lg md:text-xl">{prev.title}</span>
        </Link>
        <Link href={`/napriamy/${next.slug}`} className="group rounded-2xl border-2 border-ink p-4 text-right hover:bg-paper">
          <span className="text-sm font-semibold text-graphite">Наступний →</span>
          <span className="mt-1 block font-display text-base font-black italic leading-tight [overflow-wrap:anywhere] min-[400px]:text-lg md:text-xl">{next.title}</span>
        </Link>
      </nav>
    </>
  );
}
