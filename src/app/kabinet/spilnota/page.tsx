import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUserPage } from "@/server/page-guards";
import { listBlocked } from "@/server/community";
import { GUARDIAN_AGE, ageOn } from "@/lib/age";
import { todayKyiv } from "@/lib/status";
import { Loading, SettingsPage } from "@/components/AppPage";
import { PersonRow } from "@/components/community/PersonRow";
import { JoinForm } from "./JoinForm";
import { CommunitySettings } from "./CommunitySettings";

export const metadata: Metadata = { title: "Спільнота" };

async function Content() {
  const u = await requireUserPage();
  if (!u.username) {
    const young = !u.birthDate || ageOn(u.birthDate, todayKyiv(new Date())) < GUARDIAN_AGE;
    return (
      <div className="app-sec">
        <h2 className="text-3xl">Обери <span className="mark">юзернейм</span></h2>
        <p className="mt-4 text-lg">У спільноті можна писати дописи, шукати команду, підписуватися на людей і листуватися.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-paper p-4"><p className="font-bold">Учасники побачать</p><p className="mt-1">Юзернейм, ім’я, фото, «Про себе», інтереси, навички, дописи й кількість підписників.</p></div>
          <div className="rounded-2xl bg-paper p-4"><p className="font-bold">Ніхто з них не побачить</p><p className="mt-1">Прізвище, вік, дату народження, стать, область, пошту й телефон.</p></div>
        </div>
        <JoinForm young={young} />
      </div>
    );
  }
  const blocked = await listBlocked(u.id);
  return (
      <CommunitySettings username={u.username} policy={u.dmPolicy}>
        {blocked.length > 0 && (
          <section className="app-sec">
            <h2 className="text-xl">Заблоковані</h2>
            <p className="mt-1 text-graphite">Щоб розблокувати, відкрий профіль.</p>
            <ul className="-mx-5 mt-3 divide-y divide-line md:-mx-7">{blocked.map((p) => <li key={p.username}><PersonRow p={p} /></li>)}</ul>
          </section>
        )}
      </CommunitySettings>
  );
}

export default function CommunityPage() {
  return (
    <SettingsPage active="/kabinet/spilnota">
      <Suspense fallback={<Loading />}><Content /></Suspense>
    </SettingsPage>
  );
}
