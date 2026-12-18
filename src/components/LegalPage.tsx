import { PageHead } from "./PageHead";
import { LEGAL } from "@/lib/legal";
import { formatDate } from "@/lib/format";

export function LegalPage({ title, lead, toc, children }: { title: string; lead: string; toc: { id: string; title: string }[]; children: React.ReactNode }) {
  return (
    <>
      <PageHead title={title} lead={<p>{lead}</p>} color="bg-white" crumbs={[]} />
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[16rem_1fr] lg:gap-16">
        <nav aria-label="Зміст" className="h-fit lg:sticky lg:top-24">
          <p className="font-bold">Зміст</p>
          <ol className="mt-3 space-y-2 text-sm">
            {toc.map((t, i) => (
              <li key={t.id}><a href={`#${t.id}`} className="link-underline">{i + 1}. {t.title}</a></li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-graphite">Редакція від {formatDate(LEGAL.updatedAt)}</p>
        </nav>
        <div className="legal min-w-0 max-w-3xl space-y-10 text-[1.05rem] leading-relaxed">
          {!LEGAL.filled && (
            <p className="rounded-2xl border-2 border-dashed border-ink bg-paper p-4 text-sm">
              Чернетка: дані оператора ще не заповнені. Перед запуском їх треба вказати й погодити тексти з юристом.
            </p>
          )}
          {children}
        </div>
      </div>
    </>
  );
}

export function LSection({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
      <h2 id={`${id}-h`} className="text-[clamp(1.6rem,4vw,2.2rem)]"><span className="mark">{n}</span> {title}</h2>
      <div className="mt-4 space-y-3 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{children}</div>
    </section>
  );
}
