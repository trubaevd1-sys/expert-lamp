export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-6 pr-6" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <li key={i} className="flex items-center gap-6 whitespace-nowrap font-display text-2xl font-black italic md:text-3xl">
          {t}
          <span aria-hidden className="inline-block h-4 w-8 -skew-x-[16deg] bg-lime" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="on-dark relative -mx-2 -rotate-2 overflow-hidden border-y-2 border-ink bg-ink py-4 text-white">
      <div className="marquee-track flex w-max animate-marquee motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
