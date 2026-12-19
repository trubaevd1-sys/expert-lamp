import Link from "next/link";
import { requireAdminPage } from "@/server/page-guards";
import { listReports } from "@/server/admin";
import { getAllOpportunitiesRaw } from "@/lib/data";
import { REPORT_REASONS, type ReportReason } from "@/lib/reports";
import { DoneButton } from "./DoneButton";

export const metadata = { title: "Звернення" };

export default async function ReportsPage() {
  await requireAdminPage();
  const [rows, opps] = await Promise.all([listReports(), getAllOpportunitiesRaw()]);
  const titles = new Map(opps.map((o) => [o.slug, o.title]));
  return (
    <div className="container-page pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Звернення</h1>
      <p className="mt-2 text-graphite">Люди повідомляють про помилки на сторінках можливостей. Перевір джерело, виправ і познач «Опрацьовано».</p>
      <ul className="mt-6 space-y-3">
        {rows.map((r) => (
          <li key={r.id} className={`flex flex-wrap items-start gap-x-4 gap-y-3 rounded-2xl border-2 border-ink p-4 ${r.handled_at ? "bg-paper" : "bg-white"}`}>
            <div className="min-w-0 flex-1 basis-64">
              <p className="flex flex-wrap items-center gap-2">
                <span className={`tag ${r.handled_at ? "border border-ink/30" : r.reason === "scam" ? "bg-flamingo" : "bg-ember"}`}>{REPORT_REASONS[r.reason as ReportReason] ?? r.reason}</span>
                <time className="text-sm text-graphite" dateTime={r.created_at}>{r.created_at.slice(0, 16).replace("T", " ")}</time>
              </p>
              <p className="mt-2 font-bold">
                {titles.has(r.slug)
                  ? <Link className="link-underline" href={`/admin/mozhlyvosti/${r.slug}`}>{titles.get(r.slug)}</Link>
                  : `${r.slug} (видалено)`}
              </p>
              {r.text && <p className="mt-1 whitespace-pre-wrap break-words">{r.text}</p>}
            </div>
            <DoneButton id={r.id} done={Boolean(r.handled_at)} />
          </li>
        ))}
        {rows.length === 0 && <li className="rounded-2xl border-2 border-dashed border-ink p-8 text-center text-graphite">Звернень немає</li>}
      </ul>
    </div>
  );
}
