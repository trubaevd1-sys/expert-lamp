import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { getDirections } from "@/lib/data";
import { channelConfigured } from "@/server/delivery";
import { todayKyiv } from "@/lib/status";
import { Loading, SettingsPage } from "@/components/AppPage";
import { COVERS, type Cover } from "@/lib/community";
import { ThemePicker } from "../ThemePicker";
import { AvatarUpload } from "./AvatarUpload";
import { RemindersToggle } from "./RemindersToggle";
import { CoverPicker } from "./CoverPicker";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Профіль" };

async function Profile() {
  const u = await requireUserPage();
  const initials = ((u.firstName[0] ?? "") + (u.lastName[0] ?? "")).toUpperCase() || "Я";
  return (
    <div className="divide-y divide-line">
      <section aria-label="Фото" className="app-sec">
        <div>
          <AvatarUpload src={u.hasAvatar ? `/api/avatar/${u.id}?v=${u.avatarVersion}` : null} initials={initials} />
        </div>
      </section>
      <section className="app-sec space-y-5">
        <h2 className="text-xl">Вигляд</h2>
        <CoverPicker initial={(u.cover in COVERS ? u.cover : "lime") as Cover} />
        <ThemePicker name="theme" />
      </section>
      <section className="app-sec">
        <h2 className="text-xl">Про тебе</h2>
        <div className="mt-5">
          <ProfileForm
            p={u}
            today={todayKyiv(new Date())}
            directions={getDirections().filter((d) => d.status !== "soon").map((d) => ({ slug: d.slug, title: d.title }))}
          />
        </div>
      </section>
      <section id="nahaduvannia" className="app-sec scroll-mt-24">
        <h2 className="text-xl">Нагадування про дедлайни</h2>
        <RemindersToggle initial={u.reminders} hasEmail={Boolean(u.email)} mailReady={channelConfigured("email")} />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <SettingsPage active="/kabinet/profil">
      <Suspense fallback={<Loading />}><Profile /></Suspense>
    </SettingsPage>
  );
}
