"use client";

import { useSyncExternalStore } from "react";
import { todayKyiv } from "./status";
import { clearSavedAction, setSavedAction, syncSavedAction } from "@/app/kabinet/actions";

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

/* ---------- Збережене: localStorage + акаунт, якщо ти увійшов ---------- */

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
  const on = !cur.includes(slug);
  writeSaved(on ? [...cur, slug] : cur.filter((s) => s !== slug));
  if (meState) setSavedAction(slug, on).catch(() => {});
}

export function clearSaved() {
  writeSaved([]);
  if (meState) clearSavedAction().catch(() => {});
}

/* Позначка «локальне вже передано в акаунт»: далі головний список — з акаунта,
   інакше видалене на одному пристрої поверталося б з іншого. */
const SYNCED = "wemolod:synced:v1";
function getSynced() {
  try { return window.localStorage.getItem(SYNCED) === "1"; } catch { return false; }
}
function setSynced(on: boolean) {
  try { if (on) window.localStorage.setItem(SYNCED, "1"); else window.localStorage.removeItem(SYNCED); } catch {}
}

/* ---------- Поточний користувач (для шапки й кнопок) ---------- */

export type Me = { firstName: string; initials: string; avatar: string | null; role: "user" | "admin"; onboarded: boolean; tracked: string[] };

/** undefined — ще завантажується, null — гість. */
let meState: Me | null | undefined = undefined;
let meLoading = false;
const meListeners = new Set<() => void>();

function emitMe() {
  meListeners.forEach((l) => l());
}

export function refreshMe() {
  if (meLoading) return;
  meLoading = true;
  fetch("/api/me", { cache: "no-store" })
    .then((r) => r.json())
    .then(async (j: { user: Me | null }) => {
      meState = j.user;
      emitMe();
      if (j.user) {
        const merged = await syncSavedAction(getSynced() ? [] : readSaved());
        if (merged) {
          writeSaved(merged);
          setSynced(true);
        }
      } else {
        setSynced(false);
      }
    })
    .catch(() => {
      meState = null;
      emitMe();
    })
    .finally(() => {
      meLoading = false;
    });
}

function subscribeMe(cb: () => void) {
  meListeners.add(cb);
  if (meState === undefined) refreshMe();
  return () => meListeners.delete(cb);
}

export function useMe(): Me | null | undefined {
  return useSyncExternalStore(subscribeMe, () => meState, () => undefined);
}

/** Після виходу: забути користувача і локальне збережене на цьому пристрої. */
export function forgetMe() {
  meState = null;
  emitMe();
  setSynced(false);
  clearSaved();
}
