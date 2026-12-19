"use client";

import { useSyncExternalStore } from "react";
import { todayKyiv } from "./status";
import type { Skill } from "./community";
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

/* Зміни, які сервер ще не підтвердив: список з акаунта не повинен їх затерти. */
const unsynced = new Map<string, boolean>();

const withChange = (list: string[], slug: string, on: boolean) =>
  on ? (list.includes(slug) ? list : [...list, slug]) : list.filter((s) => s !== slug);

function pushSaved(slug: string, on: boolean) {
  return setSavedAction(slug, on)
    .catch(() => {})
    .then(() => {
      if (unsynced.get(slug) === on) unsynced.delete(slug);
    });
}

export function toggleSaved(slug: string) {
  const cur = readSaved();
  const on = !cur.includes(slug);
  writeSaved(withChange(cur, slug, on));
  // гість — лише в браузері; поки невідомо, хто це, — чекаємо відповіді /api/me
  if (meState === null) return;
  unsynced.set(slug, on);
  if (meState) pushSaved(slug, on);
}

export function clearSaved() {
  unsynced.clear();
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

export type Me = { username: string | null; firstName: string; initials: string; avatar: string | null; role: "user" | "admin"; onboarded: boolean; tracked: string[]; skills: Skill[] };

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
      refreshUnread();
      if (j.user) {
        await Promise.all([...unsynced].map(([slug, on]) => pushSaved(slug, on)));
        const merged = await syncSavedAction(getSynced() ? [] : readSaved());
        if (merged) {
          writeSaved([...unsynced].reduce((list, [slug, on]) => withChange(list, slug, on), merged));
          setSynced(true);
        }
      } else {
        unsynced.clear();
        setSynced(false);
      }
    })
    .catch(() => {
      unsynced.clear();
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

/* ---------- Нове у спільноті ---------- */

export type Unread = { messages: number; activity: number };
const NO_UNREAD: Unread = { messages: 0, activity: 0 };
const UNREAD_MS = 30_000;
let unread = NO_UNREAD;
let unreadTimer: ReturnType<typeof setInterval> | undefined;
const unreadListeners = new Set<() => void>();

export function refreshUnread() {
  if (!meState?.username || document.visibilityState !== "visible") return;
  fetch("/api/me/unread", { cache: "no-store" })
    .then((r) => r.json())
    .then((j: Unread) => {
      if (j.messages === unread.messages && j.activity === unread.activity) return;
      unread = j;
      unreadListeners.forEach((l) => l());
    })
    .catch(() => {});
}

function subscribeUnread(cb: () => void) {
  unreadListeners.add(cb);
  // один таймер на всю сторінку
  if (unreadListeners.size === 1) {
    unreadTimer = setInterval(refreshUnread, UNREAD_MS);
    document.addEventListener("visibilitychange", refreshUnread);
  }
  return () => {
    unreadListeners.delete(cb);
    if (unreadListeners.size === 0) {
      clearInterval(unreadTimer);
      document.removeEventListener("visibilitychange", refreshUnread);
    }
  };
}

export function useUnread(): Unread {
  return useSyncExternalStore(subscribeUnread, () => unread, () => NO_UNREAD);
}

/** Після виходу: забути користувача і локальне збережене на цьому пристрої. */
export function forgetMe() {
  meState = null;
  unread = NO_UNREAD;
  unreadListeners.forEach((l) => l());
  emitMe();
  setSynced(false);
  clearSaved();
}
