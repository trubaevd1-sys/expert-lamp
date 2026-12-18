import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUserPage } from "@/server/page-guards";
import { todayKyiv } from "@/lib/status";
import { OnboardForm } from "./OnboardForm";

export const metadata: Metadata = { title: "Знайомство" };

async function Gate() {
  const u = await requireUserPage({ allowNew: true });
  if (u.onboarded) redirect("/kabinet");
  return <OnboardForm today={todayKyiv(new Date())} />;
}

export default function StartPage() {
  return (
    <div className="container-page max-w-2xl pt-10 md:pt-14">
      <p className="font-bold uppercase tracking-wide text-graphite">Крок 2 з 2</p>
      <h1 className="mt-2 text-[clamp(2.4rem,7vw,4rem)]">
        Давай <span className="mark">знайомитись</span>
      </h1>
      <p className="mt-4 text-lg">Три поля — і кабінет готовий. Фото, біографію й інтереси додаси потім у профілі.</p>
      <div className="mt-8 rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-paper" />}>
          <Gate />
        </Suspense>
      </div>
    </div>
  );
}
