import Link from "next/link";

export function PageHead({
  eyebrow,
  title,
  lead,
  crumbs,
  color = "bg-lime",
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
  color?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={`edge-skew ${color} pt-8 md:pt-12`}>
      <div className="container-page">
        {crumbs && (
          <nav aria-label="Навігаційний ланцюжок" className="mb-6 text-sm font-semibold">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="underline-offset-4 hover:underline">Головна</Link></li>
              {crumbs.map((c) => (
                <li key={c.href} className="flex items-center gap-1.5">
                  <span aria-hidden>/</span>
                  <Link href={c.href} className="underline-offset-4 hover:underline">{c.label}</Link>
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && <p className="font-bold uppercase tracking-wide">{eyebrow}</p>}
        <h1 className="mt-2 max-w-4xl text-[clamp(2.5rem,8vw,5rem)]">{title}</h1>
        {lead && <div className="mt-5 max-w-2xl text-lg md:text-xl">{lead}</div>}
        {children}
      </div>
    </section>
  );
}
