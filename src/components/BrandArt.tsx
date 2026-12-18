import Image from "next/image";
import { PHOTOS, type PhotoKey } from "@/lib/photos";
import { BG, type BrandColor } from "@/lib/colors";

/**
 * Фото або — поки фото немає — фірмовий «постер»: кольорове поле,
 * велике похиле слово, візерунок і скошена плашка.
 */
export function BrandArt({
  photo,
  word,
  color = "lime",
  pattern = "dots",
  className = "",
  sizes = "(min-width: 1024px) 40vw, 100vw",
  priority = false,
}: {
  photo?: PhotoKey;
  word: string;
  color?: BrandColor;
  pattern?: "dots" | "stripes" | "none";
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const slot = photo ? PHOTOS[photo] : null;
  if (slot?.src) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image src={slot.src} alt={slot.alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  const onDark = color === "lime" ? "text-ink" : "text-ink";
  return (
    <div className={`relative overflow-hidden ${BG[color]} ${onDark} ${className}`} aria-hidden>
      {pattern !== "none" && <div className={`absolute inset-0 opacity-[0.14] ${pattern === "dots" ? "dots" : "stripes"}`} />}
      <span className="absolute -left-[4%] bottom-[-0.12em] select-none whitespace-nowrap font-display text-[clamp(4.5rem,14vw,11rem)] font-black italic leading-none tracking-tight">
        {word}
      </span>
      <span className="absolute right-[8%] top-[10%] h-[14%] w-[34%] -skew-x-[16deg] border-2 border-ink bg-white" />
      <span className="absolute right-[18%] top-[30%] h-[9%] w-[22%] -skew-x-[16deg] bg-ink" />
    </div>
  );
}
