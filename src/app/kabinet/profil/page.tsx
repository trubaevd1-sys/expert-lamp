import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getDirections } from "@/lib/data";
import { channelConfigured } from "@/server/delivery";
import { todayKyiv } from "@/lib/status";
import { AvatarUpload } from "./AvatarUpload";
import { RemindersToggle } from "./RemindersToggle";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Профіль" };

async function Profile() {
  const u = await requireUserPage();
  const initials = ((u.firstName[0] ?? "") + (u.lastName[0] ?? "")).toUpperCase() || "Я";
  return (
    <div className="space-y-8">
      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <h2 className="text-2xl">Фото</h2>
        <div className="mt-5">
          <AvatarUpload src={u.hasAvatar ? `/api/avatar/${u.id}?v=${u.avatarVersion}` : null} initials={initials} />
        </div>
      </section>
      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <h2 className="text-2xl">Про тебе</h2>
        <div className="mt-5">
          <ProfileForm
            p={u}
            today={todayKyiv(new Date())}
            directions={getDirections().filter((d) => d.status !== "soon").map((d) => ({ slug: d.slug, title: d.title }))}
          />
        </div>
      </section>
      <section id="nahaduvannia" className="scroll-mt-24 rounded-3xl border-2 border-ink bg-white p-5 md:p-8">
        <h2 className="text-2xl">Нагадування про дедлайни</h2>
        <RemindersToggle initial={u.reminders} hasEmail={Boolean(u.email)} mailReady={channelConfigured("email")} />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="container-page max-w-3xl pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Профіль</h1>
      <p className="mt-2 text-graphite">Профіль приватний: інші користувачі його не бачать — публічних сторінок у нас немає.</p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}>
          <Profile />
        </Suspense>
      </div>
    </div>
  );
}
