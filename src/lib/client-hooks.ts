"use client";

import { useSyncExternalStore } from "react";
import { todayKyiv } from "./status";

/* ---------- Сьогоднішня дата (тільки в браузері) ---------- */

let todayCache: string | null = null;
const noopSubscribe = () => () => {};

function getToday() {
  if (todayCache === null) todayCache = todayKyiv(new Date());
  return todayCache;
}

/** Повертає РРРР-ММ-ДД у браузері і null під час серверного рендеру. */
export function useToday(): string | null {
  return useSyncExternalStore(noopSubscribe, getToday, () => null);
}

/* ---------- Збережене: localStorage, без реєстрації ---------- */

const KEY = "wemolod:saved:v1";
const EMPTY: string[] = [];
let savedCache: string[] | null = null;
const listeners = new Set<() => void>();

function readSaved(): string[] {
  if (savedCache) return savedCache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    savedCache = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    savedCache = [];
  }
  return savedCache;
}

function writeSaved(next: string[]) {
  savedCache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* приватний режим — працюємо в пам'яті */
  }
  listeners.forEach((l) => l());
}

function subscribeSaved(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      savedCache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Список збережених slug. Під час серверного рендеру — порожній. */
export function useSaved(): string[] {
  return useSyncExternalStore(subscribeSaved, readSaved, () => EMPTY);
}

/** true, коли вже в браузері (щоб не показувати «0 збережених» до гідрації). */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function toggleSaved(slug: string) {
  const cur = readSaved();
  writeSaved(cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]);
}

export function clearSaved() {
  writeSaved([]);
}
