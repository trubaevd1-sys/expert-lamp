"use client";

import Link from "next/link";
import { useMe, useUnread } from "@/lib/client-hooks";
import { Avatar } from "./Avatar";
import { IconUser } from "./icons";

/** Кнопка «Увійти» або аватар з переходом у кабінет. */
export function AccountButton({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  const me = useMe();
  const unread = useUnread();
  const fresh = unread.messages + unread.activity;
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
      className={mobile ? "mt-4 inline-flex items-center gap-3 font-display text-2xl font-black italic" : "relative inline-flex items-center rounded-full transition-transform hover:-rotate-3"}
      aria-label={mobile ? undefined : `Кабінет: ${me.firstName || "мій профіль"}${fresh ? `, нового: ${fresh}` : ""}`}
    >
      <Avatar src={me.avatar} initials={me.initials} size={44} />
      {mobile && <span>Мій кабінет</span>}
      {fresh > 0 && <span aria-hidden className={`grid min-w-6 place-items-center rounded-full border-2 border-ink bg-flamingo px-1 text-xs font-bold not-italic ${mobile ? "" : "absolute -right-1.5 -top-1.5"}`}>{fresh > 99 ? "99+" : fresh}</span>}
    </Link>
  );
}
