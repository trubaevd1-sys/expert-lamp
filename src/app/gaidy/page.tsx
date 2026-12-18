import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { BG } from "@/lib/colors";
import { PageHead } from "@/components/PageHead";
import { IconArrow } from "@/components/icons";

export const metadata: Metadata = {
  title: "Гайди",
  description: "Короткі практичні гайди: фейкові вакансії, мотиваційний лист, перший хакатон, резюме без досвіду, дедлайни.",
  alternates: { canonical: "/gaidy" },
};

export default function GuidesPage() {
  return (
    <>
      <PageHead
        title={<>Гайди <span className="mark" style={{ ["--mark-color" as string]: "#fff" }}>по ділу</span></>}
        lead={<p>Коротко й практично: як подаватись, не потрапити на шахраїв і не пропустити дедлайн.</p>}
        color="bg-sky"
      />
      <div className="container-page py-12 md:py-16">
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g, i) => (
            <li key={g.slug}>
              <Link href={`/gaidy/${g.slug}`} className="group relative flex h-full flex-col rounded-2xl border-2 border-ink bg-white p-6 transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[6px_6px_0_#0A0A0A]">
                <span className={`tag-skew ${BG[g.color]} self-start`}><span>Гайд {String(i + 1).padStart(2, "0")}</span></span>
                <h2 className="mt-4 text-2xl leading-tight">{g.title}</h2>
                <p className="mt-3 flex-1 text-graphite">{g.lead}</p>
                <p className="mt-5 flex items-center justify-between font-bold">
                  <span className="text-sm text-graphite">{g.minutes} хв читання</span>
                  <IconArrow className="size-5 transition-transform group-hover:translate-x-1" />
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
