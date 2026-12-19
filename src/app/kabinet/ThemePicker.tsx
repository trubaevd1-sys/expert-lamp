"use client";

import { useSyncExternalStore } from "react";
import { THEMES, THEME_KEY, applyTheme, type Theme } from "@/lib/theme";

const EVENT = "we-cab-theme";
function read(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "auto" ? t : "dark";
  } catch {
    return "dark";
  }
}
function subscribe(cb: () => void) {
  const media = matchMedia("(prefers-color-scheme: light)");
  const change = () => { applyTheme(read()); cb(); };
  window.addEventListener(EVENT, change);
  window.addEventListener("storage", change);
  media.addEventListener("change", change);
  return () => {
    window.removeEventListener(EVENT, change);
    window.removeEventListener("storage", change);
    media.removeEventListener("change", change);
  };
}

export function ThemePicker({ name }: { name: string }) {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-graphite">Тема кабінету</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.entries(THEMES) as [Theme, string][]).map(([k, v]) => (
          <label key={k} className="cursor-pointer">
            <input type="radio" name={name} value={k} checked={theme === k} className="peer sr-only"
              onChange={() => { try { localStorage.setItem(THEME_KEY, k); } catch { /* приватний режим */ } applyTheme(k); window.dispatchEvent(new Event(EVENT)); }} />
            <span className="inline-flex min-h-11 items-center rounded-full border border-edge px-4 font-medium peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">{v}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
