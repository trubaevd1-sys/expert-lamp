"use client";

import { toggleSaved, useHydrated, useSaved } from "@/lib/client-hooks";
import { IconBookmark } from "./icons";
import { useState } from "react";

export function SaveButton({ slug, title, variant = "icon" }: { slug: string; title: string; variant?: "icon" | "full" }) {
  const saved = useSaved().includes(slug);
  const hydrated = useHydrated();
  const [pulse, setPulse] = useState(0);
  const label = saved ? `Прибрати «${title}» зі збереженого` : `Зберегти «${title}»`;

  if (variant === "full") {
    return (
      <button
        type="button"
        aria-pressed={saved}
        disabled={!hydrated}
        onClick={() => {
          toggleSaved(slug);
          setPulse((p) => p + 1);
        }}
        className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink px-5 py-2.5 font-bold transition-colors ${saved ? "bg-ink text-lime" : "bg-white hover:bg-lime"}`}
      >
        <IconBookmark key={pulse} filled={saved} className={`size-5 ${pulse ? "animate-wiggle" : ""}`} />
        {saved ? "Збережено" : "Зберегти"}
        <span className="sr-only">: {title}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={label}
      title={saved ? "Прибрати зі збереженого" : "Зберегти"}
      disabled={!hydrated}
      onClick={() => {
        toggleSaved(slug);
        setPulse((p) => p + 1);
      }}
      className={`save-icon relative z-10 grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink transition-colors ${saved ? "bg-ink text-lime" : "bg-white hover:bg-lime"}`}
    >
      <IconBookmark key={pulse} filled={saved} className={`size-5 ${pulse ? "animate-wiggle" : ""}`} />
    </button>
  );
}
