import Link from "next/link";
import { Logo } from "./Logo";
import { HOTLINES, EMERGENCY } from "@/lib/support";
import { IS_STATIC } from "@/lib/site";
import { getDirections } from "@/lib/content";

export function Footer() {
  const directions = getDirections();
  return (
    <footer className="on-dark mt-auto border-t-[6px] border-lime bg-ink pt-16 text-white">
      <div className="container-page pb-10">
        <div className="grid gap-12 md:grid-cols-[1.3fr_1fr_1fr] lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo dark width={168} className="h-auto w-[150px] md:w-[168px]" />
            <p className="mt-6 max-w-sm text-white/80">
              Навчання, перша робота, гранти, команда й підтримка для молоді 14–30 років. В одному місці, без реєстрації.
            </p>
            <Link href="/mozhlyvosti" className="btn-primary mt-8">
              Знайти можливість
            </Link>
          </div>

          <nav aria-label="Сайт">
            <h2 className="text-xl text-lime">Сайт</h2>
            <ul className="mt-4 space-y-2.5">
              <li><Link className="hover:text-lime hover:underline" href="/mozhlyvosti">Можливості</Link></li>
              <li><Link className="hover:text-lime hover:underline" href="/napriamy">Усі напрями</Link></li>
              <li><Link className="hover:text-lime hover:underline" href="/gaidy">Гайди</Link></li>
              {!IS_STATIC && <li><Link className="hover:text-lime hover:underline" href="/kabinet">Мій кабінет</Link></li>}
              <li><Link className="hover:text-lime hover:underline" href="/zberezhene">Збережене</Link></li>
              <li><Link className="hover:text-lime hover:underline" href="/pidtrymka">Підтримка</Link></li>
              <li><Link className="hover:text-lime hover:underline" href="/pro-proekt">Про проєкт</Link></li>
            </ul>
          </nav>

          <nav aria-label="Напрями">
            <h2 className="text-xl text-lime">Напрями</h2>
            <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2.5 text-[0.95rem]">
              {directions.slice(0, 6).map((d) => (
                <li key={d.slug}>
                  <Link className="hover:text-lime hover:underline" href={`/napriamy/${d.slug}`}>{d.title}</Link>
                </li>
              ))}
              <li><Link className="font-bold text-lime underline" href="/napriamy">Ще 6 →</Link></li>
            </ul>
          </nav>

          <section aria-labelledby="footer-help" className="md:col-span-3 lg:col-span-1">
            <h2 id="footer-help" className="text-xl text-lime">Потрібна допомога?</h2>
            <ul className="mt-4 space-y-3">
              {HOTLINES.map((h) => (
                <li key={h.name}>
                  <span className="block text-sm text-white/70">{h.name}</span>
                  <span className="flex flex-wrap gap-x-3">
                    {h.phones.map((p) => (
                      <a key={p.tel} href={`tel:${p.tel}`} className="font-display text-xl font-black italic text-white hover:text-lime">
                        {p.label}
                      </a>
                    ))}
                  </span>
                </li>
              ))}
              <li>
                <span className="block text-sm text-white/70">Екстрена допомога</span>
                <a href={`tel:${EMERGENCY.tel}`} className="font-display text-xl font-black italic hover:text-lime">{EMERGENCY.label}</a>
              </li>
            </ul>
          </section>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/20 pt-6 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
          <p>WE МОЛОДЬ — молодіжна платформа. Каталог працює без реєстрації. Умови можливостей завжди перевіряй на офіційному сайті.</p>
          {!IS_STATIC && <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><Link className="underline hover:text-lime" href="/umovy">Умови користування</Link></li>
            <li><Link className="underline hover:text-lime" href="/pryvatnist">Конфіденційність</Link></li>
          </ul>}
        </div>
      </div>
    </footer>
  );
}
