import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { listUserSessions } from "@/server/auth";
import { formatDate } from "@/lib/format";
import { DeleteAccount, LogoutButtons } from "./DangerZone";
import { IconShield } from "@/components/icons";

export const metadata: Metadata = { title: "Безпека й дані" };

function mask(v: string) {
  if (v.includes("@")) {
    const [a, b] = v.split("@");
    return `${a.slice(0, 2)}${"•".repeat(Math.max(1, a.length - 2))}@${b}`;
  }
  return v.slice(0, 6) + " ••• •• " + v.slice(-2);
}

function device(ua: string) {
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Пристрій";
  const br = /Edg\//.test(ua) ? "Edge" : /Firefox/.test(ua) ? "Firefox" : /Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "браузер";
  return `${os} · ${br}`;
}

async function Data() {
  const u = await requireUserPage();
  const sessions = await listUserSessions(u.id);
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <h2 className="text-2xl">Як ти входиш</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-paper p-4"><dt className="text-sm font-semibold text-graphite">Пошта</dt><dd className="font-bold break-all">{u.email ? mask(u.email) : "—"}</dd></div>
          <div className="rounded-2xl bg-paper p-4"><dt className="text-sm font-semibold text-graphite">Телефон</dt><dd className="font-bold">{u.phone ? mask(u.phone) : "—"}</dd></div>
        </dl>
        <p className="mt-4 flex gap-2 text-sm text-graphite"><IconShield className="size-5 shrink-0" /> Ми ніколи не просимо код у чаті, дзвінком чи листом. Якщо хтось просить — це шахрай.</p>
      </section>

      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <h2 className="text-2xl">Активні входи</h2>
        <ul className="mt-4 divide-y-2 divide-ink/10">
          {sessions.map((s, i) => (
            <li key={i} className="flex justify-between gap-3 py-2">
              <span className="font-semibold">{device(s.user_agent ?? "")}</span>
              <span className="text-sm text-graphite">з {formatDate(s.created_at.slice(0, 10))}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5"><LogoutButtons /></div>
      </section>

      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <h2 className="text-2xl">Твої дані</h2>
        <p className="mt-2 max-w-2xl">
          Можеш будь-коли завантажити все, що ми про тебе зберігаємо, або видалити акаунт. Детальніше — у{" "}
          <Link href="/pryvatnist" className="link-underline font-semibold">Політиці конфіденційності</Link>.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href="/api/me/export" download className="btn-primary">Завантажити мої дані (JSON)</a>
        </div>
        <div className="mt-8 border-t-2 border-ink/10 pt-6">
          <DeleteAccount />
        </div>
      </section>
    </div>
  );
}

export default function DataPage() {
  return (
    <div className="container-page max-w-3xl pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Безпека й дані</h1>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}>
          <Data />
        </Suspense>
      </div>
    </div>
  );
}
