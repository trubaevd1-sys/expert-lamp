import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { AdminNav, AdminTabs } from "./AdminNav";

export const metadata: Metadata = {
  title: { default: "Адмінка", template: "%s · Адмінка" },
  robots: { index: false, follow: false },
};

/** Не-адміністратори бачать 404 — існування адмінки не розкриваємо. */
async function Gate({ children }: { children: React.ReactNode }) {
  const u = await getSessionUser();
  if (!u || u.role !== "admin") notFound();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[70vh] bg-paper pb-16">
      <div className="on-dark border-b-2 border-ink bg-ink text-white">
        <div className="container-page flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
          <p className="font-display text-xl font-black italic"><span className="bg-lime px-1.5 text-ink">ADMIN</span></p>
          <Suspense fallback={<AdminTabs active={null} />}>
            <AdminNav />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={<div className="container-page pt-10"><div className="h-64 animate-pulse rounded-3xl bg-white" /></div>}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}
