import Link from "next/link";
import { getDirections, getOpportunities } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { HeroVisual } from "@/components/HeroVisual";
import { Marquee } from "@/components/Marquee";
import { Deadlines } from "@/components/Deadlines";
import { DirectionTile } from "@/components/DirectionTile";
import { SupportBlock } from "@/components/SupportBlock";
import { IconArrow } from "@/components/icons";

const PATH = [
  { n: "01", title: "Навчання", text: "Курс дає навичку.", href: "/napriamy/osvita", color: "bg-sky" },
  { n: "02", title: "Досвід", text: "Підробіток чи волонтерство дає досвід.", href: "/napriamy/robota", color: "bg-ember" },
  { n: "03", title: "Команда", text: "Хакатон перевіряє ідею, ментор допомагає її розвинути.", href: "/napriamy/podii", color: "bg-flamingo" },
  { n: "04", title: "Проєкт", text: "Грант оплачує реалізацію.", href: "/napriamy/granty", color: "bg-white" },
];

export default async function Home() {
  const directions = getDirections();
  const opps = await getOpportunities();
  const cards = opps.map(toCard);

  return (
    <>
      {/* ---------- Перший екран ---------- */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-10 pb-14 pt-8 md:pt-14 lg:grid-cols-[1.15fr_1fr] lg:gap-6 lg:pb-20 lg:pt-16">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-3 py-1 text-sm font-bold">
              <span aria-hidden className="size-2 rounded-full bg-ember" /> Для молоді 14–30 років
            </p>
            <h1 className="mt-5 text-[clamp(2.9rem,11.5vw,5.6rem)]">
              Від першого кроку до <span className="mark">власного</span> результату
            </h1>
            <p className="mt-6 max-w-xl text-lg md:text-xl">
              Навчання, перша робота, гранти, хакатони й підтримка — в одному місці. Без реєстрації. Кожна можливість — з дедлайном і посиланням на офіційне джерело.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
              <Link href="/mozhlyvosti" className="btn-primary text-xl">
                Знайти можливість <IconArrow className="size-6" />
              </Link>
              <Link href="#napriamy" className="font-bold underline decoration-2 underline-offset-4 hover:decoration-lime-deep hover:decoration-4">
                або глянь 12 напрямів
              </Link>
            </div>
          </div>

          <HeroVisual />
        </div>
        <Marquee items={directions.map((d) => d.title)} />
      </section>

      {/* ---------- Найближчі дедлайни ---------- */}
      <section aria-labelledby="deadlines-title" className="container-page py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="deadlines-title" className="reveal text-[clamp(2.2rem,6vw,4rem)]">
            Найближчі <span className="mark" style={{ ["--mark-color" as string]: "var(--color-ember)" }}>дедлайни</span>
          </h2>
          <Link href="/mozhlyvosti" className="btn-ghost">
            Усі можливості <IconArrow className="size-5" />
          </Link>
        </div>
        <p className="mt-4 max-w-2xl text-graphite">Не відкладай: подача закривається швидше, ніж здається. Збережи те, що цікаво, і повернись, коли зручно.</p>
        <div className="mt-10">
          <Deadlines items={cards} />
        </div>
      </section>

      {/* ---------- 12 напрямів ---------- */}
      <section id="napriamy" aria-labelledby="dirs-title" className="bg-paper py-16 md:py-24">
        <div className="container-page">
          <h2 id="dirs-title" className="reveal text-[clamp(2.2rem,6vw,4rem)]">
            <span className="mark">12</span> напрямів
          </h2>
          <p className="mt-4 max-w-2xl text-graphite">
            Частина вже працює, частина — в розробці. Ми чесно позначаємо, що є, а що буде <b className="text-ink">скоро</b>.
          </p>
          <ul className="mt-10 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {directions.map((d) => (
              <li key={d.slug} className="reveal">
                <DirectionTile d={d} count={opps.filter((o) => o.directions.includes(d.slug)).length} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Шлях ---------- */}
      <div className="bg-flamingo">
      <section aria-labelledby="path-title" className="edge-skew bg-lime pt-16 md:pt-24">
        <div className="container-page">
          <h2 id="path-title" className="reveal max-w-3xl text-[clamp(2.2rem,6vw,4rem)]">Твій шлях: крок за кроком</h2>
          <ol className="mt-12 grid gap-4 md:grid-cols-4 md:gap-0">
            {PATH.map((s, i) => (
              <li key={s.n} className="reveal relative md:pr-6">
                <Link
                  href={s.href}
                  className={`group flex h-full flex-col rounded-2xl border-2 border-ink ${s.color} p-6 shadow-[6px_6px_0_var(--color-ink)] transition-transform hover:-translate-y-1`}
                >
                  <span className="font-display text-5xl font-black italic">{s.n}</span>
                  <span className="mt-6 font-display text-3xl font-black italic">{s.title}</span>
                  <span className="mt-2">{s.text}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-6 text-sm font-bold underline-offset-4 group-hover:underline">
                    Дивитись <IconArrow className="size-4" />
                  </span>
                </Link>
                {i < PATH.length - 1 && (
                  <span aria-hidden className="absolute -right-0 top-1/2 z-10 hidden h-4 w-6 -translate-y-1/2 -skew-x-[16deg] bg-ink md:block" />
                )}
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-2xl text-lg font-semibold">
            Почни з будь-якого кроку. Головне — зробити перший.
          </p>
        </div>
      </section>
      </div>

      {/* ---------- Підтримка ---------- */}
      <SupportBlock />
    </>
  );
}
