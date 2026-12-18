import type { Metadata } from "next";
import { Suspense } from "react";
import { KabinetTabs, TabList } from "./KabinetTabs";

export const metadata: Metadata = {
  title: { default: "Кабінет", template: "%s · Кабінет · WE МОЛОДЬ" },
  robots: { index: false, follow: false },
};

export default function KabinetLayout({ children }: LayoutProps<"/kabinet">) {
  return (
    <div className="bg-paper pb-16">
      <div className="border-b-2 border-ink bg-white">
        <div className="container-page py-3">
          <Suspense fallback={<TabList active={null} />}>
            <KabinetTabs />
          </Suspense>
        </div>
      </div>
      {children}
    </div>
  );
}
