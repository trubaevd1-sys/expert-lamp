"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useMe } from "@/lib/client-hooks";
import { trackAction } from "@/app/kabinet/actions";
import { IconCheck, IconPlus } from "./icons";

export function TrackButton({ slug }: { slug: string }) {
  const me = useMe();
  const [added, setAdded] = useState(false);
  const [pending, start] = useTransition();
  const cls = "inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink px-5 py-2.5 font-bold transition-colors";

  if (me === undefined) return <span aria-hidden className="inline-block h-12 w-48" />;
  if (!me) {
    return (
      <Link href="/uviyty" className={`${cls} bg-white hover:bg-lime`}>
        <IconPlus className="size-5" /> Увійти й відстежувати
      </Link>
    );
  }
  if (added || me.tracked.includes(slug)) {
    return (
      <Link href="/kabinet/zayavky" className={`${cls} bg-ink text-lime`}>
        <IconCheck className="size-5" /> У трекері — відкрити
      </Link>
    );
  }
  return (
    <button type="button" disabled={pending} className={`${cls} bg-white hover:bg-lime`}
      onClick={() => start(async () => { const r = await trackAction(slug); if (r.ok) setAdded(true); })}>
      <IconPlus className="size-5" /> {pending ? "Додаємо…" : "Додати в трекер"}
    </button>
  );
}
