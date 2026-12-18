import type { Metadata } from "next";
import { getDirections, getOpportunities } from "@/lib/data";
import { PageHead } from "@/components/PageHead";
import { DirectionTile } from "@/components/DirectionTile";

export const metadata: Metadata = {
  title: "12 напрямів",
  description: "Спільнота, освіта, робота, гранти, хакатони, стартапи, фонд, підтримка, міжнародне, волонтерство, портфоліо й AI-помічник. Що вже працює, а що — скоро.",
  alternates: { canonical: "/napriamy" },
};

export default async function DirectionsPage() {
  const dirs = getDirections();
  const opps = await getOpportunities();
  const live = dirs.filter((d) => d.status !== "soon").length;
  return (
    <>
      <PageHead
        title={<>12 напрямів. <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>Чесно.</span></>}
        lead={<p>Зараз працює {live} з 12. Решта позначені «Скоро» — ми не вдаємо, що вони вже є.</p>}
      />
      <div className="container-page py-12 md:py-16">
        <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
          {dirs.map((d) => (
            <li key={d.slug}>
              <DirectionTile d={d} count={opps.filter((o) => o.directions.includes(d.slug)).length} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
