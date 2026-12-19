import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { channelAvailable } from "@/server/delivery";
import { LoginForm } from "./LoginForm";
import { Mark } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Вхід",
  description: "Увійди у WE МОЛОДЬ кодом з пошти або SMS — без пароля.",
  robots: { index: false },
};

async function LoginGate() {
  const u = await getSessionUser();
  if (u) redirect(u.onboarded ? "/kabinet" : "/kabinet/start");
  return <LoginForm available={{ email: await channelAvailable("email"), phone: await channelAvailable("phone") }} />;
}

export default function LoginPage() {
  return (
    <section className="relative overflow-hidden bg-paper">
      <div aria-hidden className="dots absolute inset-0 opacity-40" />
      <div className="container-page relative grid gap-6 py-8 lg:gap-10 md:py-20 lg:grid-cols-[1fr_28rem] lg:items-center">
        <div>
          <Mark width={120} className="hidden h-auto w-28 lg:block" />
          <h1 className="lg:mt-6 text-[clamp(2.6rem,8vw,5rem)]">
            Твій <span className="mark">кабінет</span>
          </h1>
          <ul className="mt-6 hidden max-w-md space-y-3 text-lg lg:block">
            <li className="flex gap-3"><span aria-hidden className="mt-2 size-3 shrink-0 -skew-x-12 bg-ember" /> Збережене на всіх твоїх пристроях</li>
            <li className="flex gap-3"><span aria-hidden className="mt-2 size-3 shrink-0 -skew-x-12 bg-sky" /> Трекер заявок з чеклістом</li>
            <li className="flex gap-3"><span aria-hidden className="mt-2 size-3 shrink-0 -skew-x-12 bg-flamingo" /> Підбірка можливостей під твій вік та інтереси</li>
            <li className="flex gap-3"><span aria-hidden className="mt-2 size-3 shrink-0 -skew-x-12 bg-lime" /> Стрічка, пошук команди й повідомлення</li>
          </ul>
        </div>
        <div className="rounded-3xl border-2 border-ink bg-white p-6 shadow-[8px_8px_0_#0A0A0A] md:p-8">
          <h2 className="text-3xl">Вхід або реєстрація</h2>
          <p className="mt-2 text-graphite">Одна дія для обох — без пароля.</p>
          <div className="mt-6">
            <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-paper" />}>
              <LoginGate />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
