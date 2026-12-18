import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, getGuide } from "@/lib/guides";
import { BG } from "@/lib/colors";
import { getDirection } from "@/lib/data";
import { IconArrow, IconCheck } from "@/components/icons";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/gaidy/[slug]">): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return { title: "Не знайдено" };
  return { title: g.title, description: g.lead, alternates: { canonical: `/gaidy/${g.slug}` }, openGraph: { images: ["/opengraph-image.png"] } };
}

export default async function GuidePage({ params }: PageProps<"/gaidy/[slug]">) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const idx = GUIDES.indexOf(g);
  const next = GUIDES[(idx + 1) % GUIDES.length];
  return (
    <article>
      <header className={`edge-skew ${BG[g.color]} pt-8 md:pt-12`}>
        <div className="container-page">
          <nav aria-label="Навігаційний ланцюжок" className="mb-6 text-sm font-semibold">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="underline-offset-4 hover:underline">Головна</Link></li>
              <li aria-hidden>/</li>
              <li><Link href="/gaidy" className="underline-offset-4 hover:underline">Гайди</Link></li>
            </ol>
          </nav>
          <h1 className="max-w-4xl text-[clamp(2.4rem,7vw,4.5rem)]">{g.title}</h1>
          <p className="mt-5 max-w-2xl text-lg md:text-xl">{g.lead}</p>
          <p className="mt-4 font-bold">{g.minutes} хв читання</p>
        </div>
      </header>
      <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_20rem] lg:gap-14">
        <div className="min-w-0 max-w-3xl space-y-10">
          {g.sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-[clamp(1.6rem,4vw,2.2rem)]">{s.title}</h2>
              {s.text && <p className="mt-3 text-lg leading-relaxed">{s.text}</p>}
              {s.points && (
                <ul className="mt-4 space-y-3">
                  {s.points.map((p) => (
                    <li key={p} className="flex gap-3 text-lg leading-relaxed">
                      <span aria-hidden className={`mt-2.5 size-3 shrink-0 -skew-x-12 ${BG[g.color]} border border-ink`} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          {g.checklist && (
            <div className="rounded-2xl border-2 border-ink bg-ink p-5 text-white on-dark">
              <h2 className="text-xl">Перевір себе</h2>
              <ul className="mt-3 space-y-2">
                {g.checklist.map((c) => <li key={c} className="flex gap-2"><IconCheck className="mt-0.5 size-5 shrink-0 text-lime" /> {c}</li>)}
              </ul>
            </div>
          )}
          <div className="rounded-2xl border-2 border-ink bg-white p-5">
            <h2 className="text-xl">Можливості в темі</h2>
            <ul className="mt-3 space-y-2">
              {g.directions.map((d) => {
                const dir = getDirection(d);
                return dir ? <li key={d}><Link href={`/napriamy/${d}`} className="link-underline font-semibold">{dir.title}</Link></li> : null;
              })}
            </ul>
          </div>
          <Link href={`/gaidy/${next.slug}`} className="group flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-lime p-5 font-bold">
            <span><span className="block text-sm font-semibold">Наступний гайд</span>{next.title}</span>
            <IconArrow className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>
        </aside>
      </div>
    </article>
  );
}
