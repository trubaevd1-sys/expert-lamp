import Link from "next/link";
import { IconArrow } from "@/components/icons";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden">
      <div className="container-page grid min-h-[70vh] items-center gap-10 py-16 md:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="font-bold uppercase tracking-wide">Помилка 404</p>
          <h1 className="mt-3 text-[clamp(2.6rem,9vw,5.5rem)]">
            Цієї сторінки <span className="mark">немає</span>
          </h1>
          <p className="mt-5 max-w-md text-lg">
            Можливо, адресу змінили або вона з помилкою. Не біда — можливостей у нас більше, ніж одна.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
            <Link href="/mozhlyvosti" className="btn-primary">Знайти можливість <IconArrow className="size-5" /></Link>
            <Link href="/" className="font-bold underline decoration-2 underline-offset-4">На головну</Link>
          </div>
        </div>
        <div aria-hidden className="relative mx-auto aspect-square w-full max-w-md">
          <div className="mask-skew absolute inset-[8%] -rotate-6 bg-lime" />
          <span className="absolute inset-0 flex items-center justify-center whitespace-nowrap font-display text-[clamp(7rem,26vw,13rem)] font-black italic leading-none">
            4<span className="text-white [-webkit-text-stroke:3px_var(--color-ink)]">0</span>4
          </span>
        </div>
      </div>
    </section>
  );
}
