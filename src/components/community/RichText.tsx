import Link from "next/link";
import { MENTION_RE } from "@/lib/community";

/** Текст допису: @згадки стають посиланнями на профіль, зовнішні адреси лишаються текстом (захист від фішингу). */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(MENTION_RE).map((part, i) =>
        i % 2 ? <Link key={i} href={`/kabinet/liudy/${part.slice(1).toLowerCase()}`} className="font-bold underline underline-offset-2">{part}</Link> : part,
      )}
    </>
  );
}
