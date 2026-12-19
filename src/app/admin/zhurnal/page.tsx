import { requireAdminPage } from "@/server/page-guards";
import { listAudit } from "@/server/admin";

export const metadata = { title: "Журнал" };

const LABELS: Record<string, string> = {
  "user.register": "Реєстрація", "user.onboard": "Анкету заповнено", "user.delete": "Видалення акаунта",
  "user.role": "Зміна ролі", "user.block": "Блокування", "user.unblock": "Розблокування",
  "opportunity.create": "Нова можливість", "opportunity.update": "Редагування", "opportunity.delete": "Видалення можливості",
  "opportunity.publish": "Публікація", "opportunity.unpublish": "Знято з публікації", "opportunity.checked": "Звірено з джерелом",
  "community.join": "Вхід у спільноту", "community.leave": "Вихід зі спільноти",
  "post.hide": "Допис сховано", "post.show": "Допис повернуто", "user.clear_avatar": "Фото прибрано", "user.clear_bio": "«Про себе» очищено", "content.done": "Скаргу опрацьовано", "content.reopen": "Скаргу відкрито знову",
  "report.done": "Звернення опрацьовано", "report.reopen": "Звернення відкрито знову",
  "links.check": "Перевірка посилань",
};

export default async function AuditPage() {
  await requireAdminPage();
  const rows = await listAudit();
  return (
    <div className="container-page pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Журнал дій</h1>
      <p className="mt-2 text-graphite">Останні 200 подій: хто що змінив.</p>
      <ol className="mt-6 divide-y-2 divide-ink/10 rounded-2xl border-2 border-ink bg-white">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-4 gap-y-1 p-3 text-sm">
            <time className="w-36 shrink-0 font-mono text-graphite" dateTime={r.created_at}>{r.created_at.slice(0, 16).replace("T", " ")}</time>
            <span className="font-bold">{LABELS[r.action] ?? r.action}</span>
            {r.target && <span className="text-graphite">{r.target}</span>}
            <span className="ml-auto text-graphite">{r.actor || (r.actor_id ? "користувач" : "система")}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="p-6 text-center text-graphite">Поки порожньо</li>}
      </ol>
    </div>
  );
}
