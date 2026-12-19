import type { Metadata } from "next";
import { Suspense } from "react";
import { KabinetNav, NavView } from "./KabinetNav";

export const metadata: Metadata = {
  title: { default: "Кабінет", template: "%s · Кабінет · WE МОЛОДЬ" },
  robots: { index: false, follow: false },
};

export default function KabinetLayout({ children }: LayoutProps<"/kabinet">) {
  return (
    <div className="app-shell min-h-[calc(100dvh-4rem)] bg-paper md:min-h-[calc(100dvh-4.5rem)]">
      <div className="container-page flex gap-8 pb-24 lg:pb-12">
        <Suspense fallback={<NavView active={null} />}>
          <KabinetNav />
        </Suspense>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
