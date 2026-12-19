import Link from "next/link";

/** Текст допису: @згадки стають посиланнями на профіль, зовнішні адреси лишаються текстом (захист від фішингу). */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/((?<![\w@])@[a-z][a-z0-9_]{2,19}\b)/gi).map((part, i) =>
        i % 2 ? <Link key={i} href={`/kabinet/liudy/${part.slice(1).toLowerCase()}`} className="font-bold underline underline-offset-2">{part}</Link> : part,
      )}
    </>
  );
}
