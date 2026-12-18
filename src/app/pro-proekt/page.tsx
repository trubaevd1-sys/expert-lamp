import { IS_STATIC } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/PageHead";
import { IconArrow } from "@/components/icons";

export const metadata: Metadata = {
  title: "Про проєкт",
  description: "Місія, цінності й план розвитку WE МОЛОДЬ — молодіжної платформи можливостей.",
  alternates: { canonical: "/pro-proekt" },
};

const VALUES = [
  { t: "Чесно", d: "Жодних вигаданих грантів, цифр, відгуків чи партнерів. Що не працює — позначено «Скоро».", c: "bg-lime" },
  { t: "Перевірено", d: "Кожна можливість має офіційне джерело й дату перевірки. Прострочене — автоматично «Завершено».", c: "bg-sky" },
  { t: "Безпечно", d: (IS_STATIC ? "Без реєстрації, особистих повідомлень, платежів і збору персональних даних." : "Каталог — без реєстрації. Акаунт добровільний, профіль приватний, без особистих повідомлень і платежів."), c: "bg-flamingo" },
  { t: "Просто", d: "Зрозуміло за 5 секунд. Коротко, на «ти», без канцеляриту.", c: "bg-ember" },
];

const ROADMAP = [
  {
    stage: "Зараз",
    title: "База",
    done: true,
    items: ["Каталог перевірених можливостей з фільтрами", "12 напрямів з чесними статусами", "Збережене без реєстрації", ...(IS_STATIC ? [] : ["Особистий кабінет з трекером заявок"]), "Практичні гайди", "Контакти допомоги на кожній сторінці"],
  },
  {
    stage: "Далі",
    title: "Більше можливостей",
    items: ["Регулярне оновлення каталогу", "Нагадування про дедлайни", "Гайди: резюме, мотиваційний лист, перша заявка"],
  },
  {
    stage: "Потім",
    title: "Люди",
    items: ["Спільнота й пошук команди", "Ментори", "Цифрове портфоліо"],
  },
  {
    stage: "Згодом",
    title: "Власні інструменти",
    items: ["Молодіжний фонд з прозорими звітами", "AI-помічник для підбору можливостей"],
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHead
        title={<>Від першого кроку до <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>власного</span> результату</>}
        lead={<p>WE МОЛОДЬ допомагає молоді 14–30 років знайти в одному місці навчання, першу роботу, гранти, команду й підтримку. Стартуємо в Україні.</p>}
      />

      <section aria-labelledby="mission" className="container-page grid gap-8 py-14 md:grid-cols-[1fr_1.2fr] md:py-20">
        <h2 id="mission" className="text-[clamp(2.2rem,6vw,3.8rem)]">Навіщо це</h2>
        <div className="space-y-4 text-lg">
          <p>Можливостей для молоді багато, але вони розкидані по сотнях сайтів і каналів. Поки знайдеш — дедлайн уже минув.</p>
          <p>Ми збираємо їх в одному місці й вибудовуємо шлях: <b>курс</b> дає навичку, <b>підробіток</b> — досвід, <b>хакатон</b> перевіряє ідею, <b>ментор</b> допомагає її розвинути, <b>грант</b> оплачує реалізацію.</p>
          <p>Це перша версія — база. Ми свідомо почали з малого, щоб робити чесно.</p>
        </div>
      </section>

      <section aria-labelledby="values" className="bg-paper py-14 md:py-20">
        <div className="container-page">
          <h2 id="values" className="text-[clamp(2.2rem,6vw,3.8rem)]">Цінності</h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <li key={v.t} className={`rounded-2xl border-2 border-ink ${v.c} p-6 ${i % 2 ? "lg:translate-y-6" : ""}`}>
                <p className="font-display text-3xl font-black italic">{v.t}</p>
                <p className="mt-3">{v.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="roadmap" className="container-page py-14 md:py-20">
        <h2 id="roadmap" className="text-[clamp(2.2rem,6vw,3.8rem)]">План розвитку</h2>
        <p className="mt-4 max-w-2xl text-graphite">Без дат: краще запустити пізніше, але добре. Порядок може змінюватися.</p>
        <ol className="relative mt-10 grid gap-5 md:grid-cols-4">
          {ROADMAP.map((r) => (
            <li key={r.stage} className={`rounded-2xl border-2 border-ink p-6 ${r.done ? "bg-lime shadow-[6px_6px_0_var(--color-ink)]" : "border-dashed bg-white"}`}>
              <span className={`tag-skew ${r.done ? "bg-ink text-lime" : "bg-paper"}`}><span>{r.stage}</span></span>
              <h3 className="mt-4 text-2xl">{r.title}</h3>
              <ul className="mt-3 space-y-2 text-[0.98rem]">
                {r.items.map((it) => <li key={it} className="flex gap-2"><span aria-hidden>{r.done ? "✓" : "·"}</span>{it}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page pb-16">
        <div className="on-dark flex flex-col items-start gap-6 rounded-2xl bg-ink p-8 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <p className="max-w-xl font-display text-3xl font-black italic md:text-4xl">Почни з першого кроку. Він найважливіший.</p>
          <Link href="/mozhlyvosti" className="btn-primary">Знайти можливість <IconArrow className="size-5" /></Link>
        </div>
      </section>
    </>
  );
}
