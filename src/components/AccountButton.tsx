"use client";

import Link from "next/link";
import { useMe } from "@/lib/client-hooks";
import { Avatar } from "./Avatar";
import { IconUser } from "./icons";

/** Кнопка «Увійти» або аватар з переходом у кабінет. */
export function AccountButton({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  const me = useMe();
  if (me === undefined) {
    return <span aria-hidden className={mobile ? "block h-12" : "inline-block size-11 rounded-full border-2 border-ink/20"} />;
  }
  if (!me) {
    return (
      <Link
        href="/uviyty"
        onClick={onNavigate}
        className={
          mobile
            ? "btn-primary mt-4"
            : "inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-white px-3.5 py-1.5 text-sm font-bold transition-colors hover:bg-lime md:text-base"
        }
      >
        <IconUser className="size-4" />
        Увійти
      </Link>
    );
  }
  return (
    <Link
      href="/kabinet"
      onClick={onNavigate}
      className={mobile ? "mt-4 inline-flex items-center gap-3 font-display text-2xl font-black italic" : "inline-flex items-center rounded-full transition-transform hover:-rotate-3"}
      aria-label={mobile ? undefined : `Кабінет: ${me.firstName || "мій профіль"}`}
    >
      <Avatar src={me.avatar} initials={me.initials} size={44} />
      {mobile && <span>Мій кабінет</span>}
    </Link>
  );
}
