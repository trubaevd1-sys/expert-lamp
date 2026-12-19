/* eslint-disable @next/next/no-img-element -- приватне фото з API, оптимізатор тут не потрібен */
export function Avatar({ src, initials, size = 40, className = "" }: { src: string | null; initials: string; size?: number; className?: string }) {
  return (
    <span
      className={`avatar inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-ink bg-lime font-display font-black italic ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {src ? <img src={src} alt="" width={size} height={size} className="size-full object-cover" /> : initials}
    </span>
  );
}
