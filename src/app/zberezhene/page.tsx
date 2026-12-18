import type { Metadata } from "next";
import { getOpportunities } from "@/lib/data";
import { IS_STATIC } from "@/lib/site";
import { toCard } from "@/lib/cards";
import { PageHead } from "@/components/PageHead";
import { SavedList } from "@/components/SavedList";

export const metadata: Metadata = {
  title: "Збережене",
  description: "Твої збережені можливості. Працює без реєстрації.",
  robots: { index: false },
};

export default async function SavedPage() {
  const items = (await getOpportunities()).map(toCard);
  return (
    <>
      <PageHead
        title={<>Твоє <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>збережене</span></>}
        lead={<p>{IS_STATIC ? "Список живе тільки в цьому браузері — ми його не бачимо." : "Без акаунта список живе тільки в цьому браузері, і ми його не бачимо. Увійдеш — він буде на всіх твоїх пристроях."}</p>}
        color="bg-sky"
      />
      <div className="container-page py-12 md:py-16">
        <SavedList items={items} />
      </div>
    </>
  );
}
