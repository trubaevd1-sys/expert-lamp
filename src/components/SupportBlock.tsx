import Link from "next/link";
import { HOTLINES, EMERGENCY } from "@/lib/support";
import { IconArrow, IconPhone } from "./icons";

export function SupportBlock() {
  return (
    <section aria-labelledby="support-title" className="bg-flamingo">
      <div className="container-page grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <p className="font-bold uppercase tracking-wide">Підтримка</p>
          <h2 id="support-title" className="mt-3 text-[clamp(2.4rem,7vw,4.5rem)]">
            Важко? <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>Ми поруч.</span>
          </h2>
          <p className="mt-5 max-w-md text-lg">
            Ці лінії безкоштовні й анонімні. Можна просто подзвонити й поговорити — навіть якщо здається, що «нічого такого».
          </p>
          <Link href="/pidtrymka" className="mt-7 inline-flex items-center gap-2 font-bold underline decoration-2 underline-offset-4 hover:decoration-4">
            Усі контакти допомоги <IconArrow className="size-5" />
          </Link>
        </div>
        <ul className="grid gap-4">
          {HOTLINES.map((h) => (
            <li key={h.name} className="rounded-2xl border-2 border-ink bg-white p-5">
              <p className="font-bold">{h.name}</p>
              <p className="mt-1 text-sm text-graphite">{h.schedule}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                {h.phones.map((p) => (
                  <a key={p.tel} href={`tel:${p.tel}`} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 py-2 font-display text-xl font-black italic text-white hover:bg-lime hover:text-ink">
                    <IconPhone className="size-5" /> {p.label}
                  </a>
                ))}
              </div>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-ink p-5 text-white">
            <p className="font-bold">Небезпека для життя? Екстрена допомога</p>
            <a href={`tel:${EMERGENCY.tel}`} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-lime px-6 font-display text-2xl font-black italic text-ink">
              <IconPhone className="size-5" /> {EMERGENCY.label}
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
