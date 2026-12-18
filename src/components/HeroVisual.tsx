import Image from "next/image";
import { PHOTOS } from "@/lib/photos";

const STEPS = [
  { from: "Курс", to: "навичка", cls: "bg-sky", pos: "left-[2%] top-[8%] -rotate-3" },
  { from: "Підробіток", to: "досвід", cls: "bg-ember", pos: "right-[0%] top-[30%] rotate-2" },
  { from: "Хакатон", to: "ідея", cls: "bg-flamingo", pos: "left-[6%] top-[53%] -rotate-2" },
  { from: "Грант", to: "проєкт", cls: "bg-white", pos: "right-[4%] top-[76%] rotate-3" },
];

/**
 * Візуал першого екрана: скошена лаймова плашка (або фото в масці-паралелограмі,
 * коли воно з'явиться в lib/photos.ts) і «наліпки» шляху.
 */
export function HeroVisual() {
  const photo = PHOTOS.hero;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[30rem] sm:aspect-[5/4] sm:max-w-xl lg:aspect-[4/5] lg:max-w-none">
      {/* Основна плашка */}
      <div className="absolute inset-x-[6%] inset-y-[3%] -rotate-[4deg]">
        <div className="mask-skew relative h-full w-full overflow-hidden bg-lime">
          {photo.src ? (
            <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width:1024px) 40vw, 90vw" className="object-cover" />
          ) : (
            <>
              <div aria-hidden className="dots absolute inset-0 text-ink/15" />
              <span
                aria-hidden
                className="absolute bottom-[-0.08em] left-[10%] font-display text-[clamp(7rem,30vw,14rem)] font-black italic leading-none text-ink"
              >
                WE
              </span>
            </>
          )}
        </div>
      </div>

      {/* Наліпки шляху */}
      <ul aria-label="Як це працює" className="absolute inset-0">
        {STEPS.map((s, i) => (
          <li
            key={s.from}
            className={`absolute ${s.pos} animate-rise`}
            style={{ animationDelay: `${250 + i * 120}ms` }}
          >
            <span className={`flex items-center gap-2 rounded-xl border-2 border-ink ${s.cls} px-3.5 py-2 shadow-[4px_4px_0_var(--color-ink)] sm:px-4 sm:py-2.5`}>
              <span className="font-bold">{s.from}</span>
              <span aria-hidden className="inline-block h-2.5 w-5 -skew-x-[16deg] bg-ink" />
              <span className="sr-only">дає</span>
              <span className="font-display text-lg font-black italic sm:text-xl">{s.to}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
