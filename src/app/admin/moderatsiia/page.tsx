import { requireAdminPage } from "@/server/page-guards";
import { listContentReports } from "@/server/admin";
import { CONTENT_REASONS, type ContentReason } from "@/lib/community";
import { ModerationButtons } from "./ModerationButtons";

export const metadata = { title: "Модерація" };
const KIND = { post: "Допис", message: "Особисте повідомлення", user: "Профіль" };

export default async function ModerationPage() {
  await requireAdminPage();
  const rows = await listContentReports();
  return (
    <div className="container-page pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Модерація</h1>
      <p className="mt-2 max-w-3xl text-graphite">Скарги учасників, спершу нові. З особистого листування видно тільки те повідомлення, на яке поскаржилися. Якщо є загроза дитині або домагання, збережи скаргу й звернись до поліції: 102 або кіберполіція.</p>
      <ul className="mt-6 space-y-3">
        {rows.map((r) => (
          <li key={`${r.kind}-${r.target_id}-${r.handled}`} className={`rounded-2xl border-2 border-ink p-4 ${r.handled ? "bg-paper" : "bg-white"}`}>
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <b>{KIND[r.kind]}</b>
              {r.reasons.split(",").map((x) => <span key={x} className={`tag ${x === "adult" || x === "danger" ? "bg-flamingo" : "bg-ember"}`}>{CONTENT_REASONS[x as ContentReason] ?? x}</span>)}
              <span className="text-graphite">скарг: {Number(r.n)} · {r.last_at.slice(0, 16).replace("T", " ")}</span>
            </p>
            <p className="mt-2 font-bold">{r.username ? `@${r.username}` : "акаунт видалено або вийшов зі спільноти"}{r.status === "blocked" && <span className="tag ml-2 bg-flamingo">Заблоковано</span>}</p>
            <blockquote className="mt-2 whitespace-pre-wrap border-l-4 border-ink pl-3 [overflow-wrap:anywhere]">{r.snapshot}</blockquote>
            <ModerationButtons kind={r.kind} targetId={r.target_id} authorId={r.author_id} hidden={r.hidden === null ? null : Boolean(r.hidden)} blocked={r.status === "blocked"} handled={Boolean(r.handled)} />
          </li>
        ))}
        {rows.length === 0 && <li className="rounded-2xl border-2 border-dashed border-ink p-8 text-center text-graphite">Скарг немає</li>}
      </ul>
    </div>
  );
}
