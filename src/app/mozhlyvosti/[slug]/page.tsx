import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDirection, getOpportunities, getOpportunity } from "@/lib/data";
import { FORMATS, KINDS } from "@/lib/schema";
import { formatAge, formatDate, hostOf } from "@/lib/format";
import { toCard } from "@/lib/cards";
import { StatusBadge } from "@/components/StatusBadge";
import { SaveButton } from "@/components/SaveButton";
import { TrackButton } from "@/components/TrackButton";
import { CalendarButton } from "@/components/CalendarButton";
import { ReportButton } from "@/components/ReportButton";
import { OpportunityCard } from "@/components/OpportunityCard";
import { TeamCount } from "@/components/community/TeamCount";
import { IconAlert, IconArrow, IconChat, IconCheck, IconExternal, IconShield } from "@/components/icons";
import { BG } from "@/lib/colors";
import { IS_STATIC } from "@/lib/site";

export async function generateStaticParams() {
  return (await getOpportunities()).map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }: PageProps<"/mozhlyvosti/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const o = await getOpportunity(slug);
  if (!o) return { title: "Не знайдено" };
  return {
    title: o.title,
    description: o.summary,
    alternates: { canonical: `/mozhlyvosti/${o.slug}` },
    openGraph: { title: `${o.title} · WE МОЛОДЬ`, description: o.summary, images: ["/opengraph-image.png"] },
  };
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-b-2 border-ink/10 py-3 last:border-0">
      <dt className="text-sm font-semibold text-graphite">{label}</dt>
      <dd className="mt-0.5 font-bold">{children}</dd>
    </div>
  );
}

export default async function OpportunityPage({ params }: PageProps<"/mozhlyvosti/[slug]">) {
  const { slug } = await params;
  const o = await getOpportunity(slug);
  if (!o) notFound();

  const mainDir = getDirection(o.directions[0])!;
  const related = (await getOpportunities())
    .filter((x) => x.slug !== o.slug && x.directions.some((d) => o.directions.includes(d)))
    .slice(0, 2)
    .map(toCard);

  return (
    <article>
      <header className={`edge-skew ${BG[mainDir.color]} pt-8 md:pt-12`}>
        <div className="container-page">
          <nav aria-label="Навігаційний ланцюжок" className="mb-6 text-sm font-semibold">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="underline-offset-4 hover:underline">Головна</Link></li>
              <li aria-hidden>/</li>
              <li><Link href="/mozhlyvosti" className="underline-offset-4 hover:underline">Можливості</Link></li>
            </ol>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag-skew bg-ink text-white"><span>{KINDS[o.kind]}</span></span>
            <StatusBadge o={o} className="border-2 border-ink" />
            {o.directions.map((d) => {
              const dir = getDirection(d)!;
              return (
                <Link key={d} href={`/napriamy/${d}`} className="tag border-2 border-ink bg-white hover:bg-ink hover:text-white">
                  {dir.title}
                </Link>
              );
            })}
          </div>
          <h1 className="mt-5 max-w-4xl text-[clamp(2.4rem,8vw,4.8rem)]">{o.title}</h1>
          <p className="mt-5 max-w-2xl text-lg md:text-xl">{o.summary}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
              На офіційний сайт <IconExternal className="size-5" />
              <span className="sr-only">(відкриється в новій вкладці)</span>
            </a>
            <SaveButton slug={o.slug} title={o.title} variant="full" />
            {!IS_STATIC && <TrackButton slug={o.slug} />}
            {!IS_STATIC && <Link href={`/kabinet/stichka?m=${o.slug}`} className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink bg-white px-5 py-2.5 font-bold transition-colors hover:bg-lime"><IconChat className="size-5" /> Знайти команду <Suspense fallback={null}><TeamCount slug={o.slug} /></Suspense></Link>}
          </div>
        </div>
      </header>

      <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_22rem] lg:gap-14">
        <div className="min-w-0 space-y-12">
          {o.flags.includes("obligation") && o.obligationNote && (
            <aside className="flex gap-4 rounded-2xl border-2 border-ink bg-ember p-5">
              <IconAlert className="mt-0.5 size-6 shrink-0" />
              <p className="font-semibold">{o.obligationNote}</p>
            </aside>
          )}

          <section aria-labelledby="about">
            <h2 id="about" className="text-3xl md:text-4xl">Що це</h2>
            <div className="mt-4 max-w-2xl space-y-4 text-lg">
              {o.about.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>

          <section aria-labelledby="who">
            <h2 id="who" className="text-3xl md:text-4xl">Для кого</h2>
            <ul className="mt-5 max-w-2xl space-y-3">
              {o.audience.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <span aria-hidden className="mt-2 h-2.5 w-5 shrink-0 -skew-x-[16deg] bg-lime ring-2 ring-ink" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="conditions">
            <h2 id="conditions" className="text-3xl md:text-4xl">Умови</h2>
            <ul className="mt-5 max-w-2xl space-y-3">
              {o.conditions.map((c, i) => (
                <li key={i} className="flex gap-3">
                  <IconCheck className="mt-0.5 size-6 shrink-0 rounded-full bg-lime p-0.5" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </section>

          {(o.flags.includes("job-safety") || o.flags.includes("minors-work")) && (
            <section aria-labelledby="safety" className="rounded-2xl border-2 border-ink bg-paper p-6">
              <h2 id="safety" className="flex items-center gap-3 text-2xl md:text-3xl">
                <IconShield className="size-8" /> Безпека передусім
              </h2>
              <ul className="mt-4 space-y-3">
                {o.flags.includes("job-safety") && (
                  <li>
                    <b>Не плати за працевлаштування.</b> Чесний роботодавець не бере грошей за співбесіду, навчання чи «оформлення». Не надсилай фото паспорта, ID-картки чи дані банківської картки до офіційного оформлення.
                  </li>
                )}
                {o.flags.includes("minors-work") && (
                  <li>
                    <b>Тобі ще немає 18?</b> Для неповнолітніх діють інші умови праці: скорочений робочий час, обмеження на види робіт, часом — згода батьків. Перевір їх за чинним законодавством України до початку роботи.
                  </li>
                )}
              </ul>
            </section>
          )}
        </div>

        <aside aria-label="Коротко" className="order-first lg:order-none lg:h-fit">
          <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-[6px_6px_0_var(--color-ink)]">
            <h2 className="text-2xl">Коротко</h2>
            <dl className="mt-2">
              <Fact label="Дедлайн">
                {o.deadline ? formatDate(o.deadline) : "Не вказано"}
                {o.deadlineNote && <span className="mt-1 block text-sm font-normal text-graphite">{o.deadlineNote}</span>}
              </Fact>
              {o.opensAt && <Fact label="Набір відкривається">{formatDate(o.opensAt)}</Fact>}
              {(o.eventDateText || o.eventDate) && (
                <Fact label="Коли">{o.eventDateText ?? formatDate(o.eventDate!)}</Fact>
              )}
              {o.manualStatusNote && <Fact label="Статус">{o.manualStatusNote}</Fact>}
              <Fact label="Вік">
                {o.ageMin === undefined && o.ageMax === undefined && o.ageNote ? o.ageNote : formatAge(o)}
                {o.ageNote && (o.ageMin !== undefined || o.ageMax !== undefined) && (
                  <span className="mt-1 block text-sm font-normal text-graphite">{o.ageNote}</span>
                )}
              </Fact>
              <Fact label="Формат">{FORMATS[o.format]}</Fact>
              {o.location && <Fact label="Де">{o.location}</Fact>}
              {o.cost && <Fact label="Вартість">{o.cost}</Fact>}
              {o.organizer && <Fact label="Організатор">{o.organizer}</Fact>}
            </dl>
            <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-ink px-4 py-3 font-bold text-white hover:bg-lime hover:text-ink">
              <span className="min-w-0 truncate">{hostOf(o.sourceUrl)}</span>
              <IconExternal className="size-5 shrink-0" />
              <span className="sr-only">(відкриється в новій вкладці)</span>
            </a>
            <CalendarButton o={{ slug: o.slug, title: o.title, opensAt: o.opensAt, deadline: o.deadline, deadlineNote: o.deadlineNote, eventDate: o.eventDate, endDate: o.endDate, manualStatus: o.manualStatus, sourceUrl: o.sourceUrl }} />
          </div>
          <p className="mt-5 text-sm text-graphite">
            <b className="text-ink">Перевірено {formatDate(o.checkedAt)}</b> за джерелом «{o.sourceName}». Умови можуть змінитися — перед подачею звір їх на офіційному сайті.
          </p>
          {!IS_STATIC && <ReportButton slug={o.slug} />}
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="bg-paper py-14">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="related" className="text-3xl md:text-4xl">Схожі можливості</h2>
              <Link href={`/napriamy/${mainDir.slug}`} className="btn-ghost">
                Напрям «{mainDir.title}» <IconArrow className="size-5" />
              </Link>
            </div>
            <ul className="mt-8 grid gap-5 md:grid-cols-2">
              {related.map((r) => <li key={r.slug}><OpportunityCard o={r} /></li>)}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
