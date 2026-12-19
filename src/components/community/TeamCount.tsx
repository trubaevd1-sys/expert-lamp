import { io } from "next/cache";
import { countTeams } from "@/server/community";
import { plural } from "@/lib/format";

/** «3 шукають» на кнопці «Знайти команду». Сторінка можливості кешована, тому число рахуємо окремо (за Suspense). */
export async function TeamCount({ slug }: { slug: string }) {
  await io();
  const n = await countTeams(slug);
  return n > 0 ? <span className="tag bg-flamingo">{n} {plural(n, "шукає", "шукають", "шукають")}</span> : null;
}
