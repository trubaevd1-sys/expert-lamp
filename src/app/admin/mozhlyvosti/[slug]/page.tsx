import { requireAdminPage } from "@/server/page-guards";
import Link from "next/link";
import { notFound } from "next/navigation";
import { q1 } from "@/server/db";
import { getDirections } from "@/lib/data";
import { FORMATS, KINDS, type Opportunity } from "@/lib/schema";
import { todayKyiv } from "@/lib/status";
import { OppEditor } from "./OppEditor";

export const metadata = { title: "Редагування" };

export default async function EditOpp({ params }: PageProps<"/admin/mozhlyvosti/[slug]">) {
  await requireAdminPage();
  const { slug } = await params;
  const isNew = slug === "nova";
  let o: Partial<Opportunity> = { published: false, flags: [] };
  if (!isNew) {
    const row = await q1<{ data: string; published: number }>("SELECT data, published FROM opportunities WHERE slug = ?", [slug]);
    if (!row) notFound();
    o = { ...JSON.parse(row.data), published: Boolean(row.published) };
  }
  return (
    <div className="container-page max-w-5xl pt-10">
      <Link href="/admin/mozhlyvosti" className="link-underline text-sm font-bold">← Усі можливості</Link>
      <h1 className="mt-3 text-[clamp(2rem,5vw,3rem)]">{isNew ? "Нова можливість" : o.title}</h1>
      <div className="mt-8">
        <OppEditor
          o={o}
          isNew={isNew}
          today={todayKyiv(new Date())}
          kinds={Object.entries(KINDS).map(([value, label]) => ({ value, label }))}
          formats={Object.entries(FORMATS).map(([value, label]) => ({ value, label }))}
          directions={getDirections().map((d) => ({ value: d.slug, label: d.title }))}
        />
      </div>
    </div>
  );
}
