import { requireAdminPage } from "@/server/page-guards";
import { listUsers } from "@/server/admin";
import { ageOn } from "@/lib/age";
import { todayKyiv } from "@/lib/status";
import { UsersTable, type UserRow } from "./UsersTable";

export const metadata = { title: "Користувачі" };

export default async function AdminUsers({ searchParams }: PageProps<"/admin/korystuvachi">) {
  const me = await requireAdminPage();
  const sp = await searchParams;
  const search = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const users = await listUsers(search);
  const today = todayKyiv(new Date());
  const rows: UserRow[] = users.map((u) => ({
    id: u.id, name: `${u.first_name} ${u.last_name}`.trim(), contact: u.email ?? u.phone ?? "",
    age: u.birth_date ? ageOn(u.birth_date, today) : null, role: u.role, status: u.status, onboarded: Boolean(u.onboarded),
    createdAt: u.created_at, lastLogin: u.last_login_at, isMe: u.id === me?.id,
  }));
  return (
    <div className="container-page pt-10">
      <h1 className="text-[clamp(2.2rem,6vw,3.5rem)]">Користувачі</h1>
      <p className="mt-2 max-w-3xl text-graphite">Серед користувачів є неповнолітні. Дивись дані тільки для підтримки й модерації і нікому їх не передавай.</p>
      <form className="mt-6 flex max-w-xl gap-2" role="search">
        <input name="q" defaultValue={search} placeholder="Ім’я, пошта або телефон" aria-label="Пошук користувачів" className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-ink bg-white px-3" />
        <button className="rounded-full border-2 border-ink bg-lime px-5 font-bold">Знайти</button>
      </form>
      <div className="mt-6"><UsersTable rows={rows} /></div>
    </div>
  );
}
