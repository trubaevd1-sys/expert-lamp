import type { Metadata } from "next";
import Link from "next/link";
import { MIN_AGE } from "@/lib/age";

export const metadata: Metadata = { title: "Повертайся пізніше", robots: { index: false } };

export default function TooEarly() {
  return (
    <section className="container-page max-w-2xl py-16 md:py-24">
      <h1 className="text-[clamp(2.4rem,7vw,4rem)]">
        Акаунт — <span className="mark">з {MIN_AGE} років</span>
      </h1>
      <p className="mt-6 text-lg">
        Ми не створили акаунт і не зберегли твоїх даних. Але каталог, гайди й збережене працюють і без акаунта.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/mozhlyvosti" className="btn-primary">Дивитись можливості</Link>
        <Link href="/pidtrymka" className="btn-ghost">Потрібна допомога</Link>
      </div>
    </section>
  );
}
