import Image from "next/image";
import { BASE_PATH } from "@/lib/site";

/** Повний логотип. Пропорції з brand/logo.svg (472 × 231.5). */
export function Logo({ dark = false, className = "", width = 132, priority = false }: { dark?: boolean; className?: string; width?: number; priority?: boolean }) {
  return (
    <Image
      src={BASE_PATH + (dark ? "/brand/logo-dark.svg" : "/brand/logo.svg")}
      alt="WE МОЛОДЬ"
      width={width}
      height={Math.round((width * 231.5) / 472)}
      className={className}
      priority={priority}
      unoptimized
    />
  );
}

/** Компактний знак «WE» (350.3 × 159.2). */
export function Mark({ className = "", width = 64 }: { className?: string; width?: number }) {
  return (
    <Image src={BASE_PATH + "/brand/mark.svg"} alt="" aria-hidden width={width} height={Math.round((width * 159.2) / 350.3)} className={className} unoptimized />
  );
}
