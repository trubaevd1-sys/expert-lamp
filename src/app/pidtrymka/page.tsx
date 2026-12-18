import type { Metadata } from "next";
import Link from "next/link";
import { HOTLINES, EMERGENCY, SUPPORT_CHECKED_AT } from "@/lib/support";
import { BG } from "@/lib/colors";
import { formatDate } from "@/lib/format";
import { PageHead } from "@/components/PageHead";
import { IconExternal, IconPhone, IconShield } from "@/components/icons";

export const metadata: Metadata = {
  title: "Потрібна допомога",
  description: "Безкоштовні лінії допомоги для дітей і молоді: 0 800 500 225, 116 111, Lifeline Ukraine 7333. Екстрена допомога — 112.",
  alternates: { canonical: "/pidtrymka" },
};

export default function SupportPage() {
  return (
    <>
      <PageHead
        color="bg-flamingo"
        title={<>Тобі важко? <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>Подзвони.</span></>}
        lead={<p>Це безкоштовно й анонімно. Тебе вислухають і допоможуть розібратися — без осуду. Не треба чекати, поки стане «достатньо погано».</p>}
      />

      <div className="container-page space-y-6 py-12 md:py-16">
        <section aria-labelledby="sos" className="on-dark flex flex-col gap-5 rounded-2xl border-2 border-ink bg-ink p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <h2 id="sos" className="text-3xl text-lime md:text-4xl">Загроза життю?</h2>
            <p className="mt-2 max-w-lg text-white/85">Якщо тобі або комусь поруч загрожує небезпека прямо зараз — дзвони на екстрену лінію.</p>
          </div>
          <a href={`tel:${EMERGENCY.tel}`} className="inline-flex min-h-16 items-center gap-3 rounded-full bg-lime px-8 font-display text-4xl font-black italic text-ink">
            <IconPhone className="size-7" /> {EMERGENCY.label}
          </a>
        </section>

        <ul className="grid gap-6 md:grid-cols-2">
          {HOTLINES.map((h) => (
            <li key={h.name} className={`flex flex-col rounded-2xl border-2 border-ink ${BG[h.color]} p-6 md:p-8`}>
              <h2 className="text-2xl md:text-3xl">{h.name}</h2>
              <p className="mt-3">{h.who}</p>
              <ul className="mt-6 space-y-3">
                {h.phones.map((p) => (
                  <li key={p.tel}>
                    <a href={`tel:${p.tel}`} className="inline-flex min-h-14 items-center gap-3 rounded-full border-2 border-ink bg-white px-6 font-display text-3xl font-black italic hover:bg-ink hover:text-white">
                      <IconPhone className="size-6" /> {p.label}
                    </a>
                    {p.note && <span className="mt-1 block pl-2 text-sm font-semibold">{p.note}</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-6 font-semibold">{h.schedule}</p>
              <a href={h.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline mt-auto inline-flex items-center gap-2 pt-5 text-sm font-bold">
                Сайт організації <IconExternal className="size-4" />
                <span className="sr-only">(відкриється в новій вкладці)</span>
              </a>
            </li>
          ))}
        </ul>

        <section aria-labelledby="safe" className="grid gap-6 rounded-2xl border-2 border-ink bg-paper p-6 md:grid-cols-[auto_1fr] md:p-8">
          <IconShield className="size-12" />
          <div>
            <h2 id="safe" className="text-2xl md:text-3xl">Безпека онлайн</h2>
            <ul className="mt-4 space-y-2.5">
              <li><b>Не плати</b> за працевлаштування, «реєстрацію» на гранти чи «гарантований» вступ.</li>
              <li><b>Не надсилай</b> фото документів, дані банківської картки й коди з SMS незнайомцям.</li>
              <li><b>Перевіряй джерело:</b> подавайся тільки через офіційні сайти організаторів.</li>
              <li><b>Щось насторожує?</b> Порадься з дорослим, якому довіряєш, або подзвони на лінію вище.</li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="mentors" className="rounded-2xl border-2 border-dashed border-ink p-6 md:p-8">
          <h2 id="mentors" className="text-2xl md:text-3xl">Ментори — скоро</h2>
          <p className="mt-3 max-w-2xl">
            Ми готуємо менторство з навчання, кар’єри та проєктів. Без особистих повідомлень і збору даних — тільки безпечні формати.{" "}
            <Link href="/napriamy/pidtrymka" className="link-underline font-bold">Про напрям «Підтримка та менторство»</Link>
          </p>
        </section>

        <p className="text-sm text-graphite">
          Контакти перевірено {formatDate(SUPPORT_CHECKED_AT)} на сайтах організацій. Графік роботи може змінюватися — уточнюй на їхніх сайтах.
        </p>
      </div>
    </>
  );
}
