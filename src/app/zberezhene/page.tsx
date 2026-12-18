import type { Metadata } from "next";
import { getOpportunities } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { PageHead } from "@/components/PageHead";
import { SavedList } from "@/components/SavedList";

export const metadata: Metadata = {
  title: "Збережене",
  description: "Можливості, які ти зберіг. Зберігаються тільки в цьому браузері, без реєстрації.",
  robots: { index: false },
};

export default function SavedPage() {
  const items = getOpportunities().map(toCard);
  return (
    <>
      <PageHead
        title={<>Твоє <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>збережене</span></>}
        lead={<p>Без акаунта й паролів. Список живе тільки в цьому браузері — ми його не бачимо й нікуди не передаємо.</p>}
        color="bg-sky"
      />
      <div className="container-page py-12 md:py-16">
        <SavedList items={items} />
      </div>
    </>
  );
}
