"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteUserAction, setRoleAction, setUserStatusAction } from "../actions";

export type UserRow = {
  id: string; name: string; contact: string; age: number | null; role: string; status: string;
  onboarded: boolean; createdAt: string; lastLogin: string | null; isMe: boolean;
};

export function UsersTable({ rows }: { rows: UserRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => { const r = await fn(); setMsg(r.ok ? "Готово" : r.error ?? "Помилка"); router.refresh(); });

  return (
    <>
      {msg && <p role="status" className="mb-3 font-semibold">{msg}</p>}
      <div className="relative overflow-x-auto rounded-2xl border-2 border-ink bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b-2 border-ink bg-paper">
            <tr>
              <th scope="col" className="p-3">Користувач</th><th scope="col" className="p-3">Вік</th>
              <th scope="col" className="p-3">Роль / стан</th><th scope="col" className="p-3">Дати</th>
              <th scope="col" className="p-3"><span className="sr-only">Дії</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-b border-ink/10 align-top last:border-0">
                <td className="p-3"><b>{u.name || "— анкету не заповнено —"}</b>{u.isMe && " (ти)"}<div className="text-xs text-graphite">{u.contact}</div></td>
                <td className="p-3">{u.age ?? "—"}</td>
                <td className="p-3">
                  <span className={`tag ${u.role === "admin" ? "bg-lime" : "bg-paper"}`}>{u.role === "admin" ? "Адмін" : "Користувач"}</span>
                  {u.status === "blocked" && <span className="tag ml-1 bg-flamingo">Заблоковано</span>}
                </td>
                <td className="p-3 text-xs">Реєстрація: {u.createdAt.slice(0, 10)}<br />Вхід: {u.lastLogin?.slice(0, 10) ?? "—"}</td>
                <td className="p-3">
                  {!u.isMe && (
                    <div className="flex flex-wrap justify-end gap-2">
                      <button type="button" disabled={pending} className="rounded-full border-2 border-ink px-3 py-1 font-bold hover:bg-lime"
                        onClick={() => { if (confirm(u.role === "admin" ? "Забрати права адміна?" : "Зробити адміністратором? Адмін бачить дані всіх користувачів.")) act(() => setRoleAction(u.id, u.role === "admin" ? "user" : "admin")); }}>
                        {u.role === "admin" ? "Зняти адміна" : "Зробити адміном"}
                      </button>
                      <button type="button" disabled={pending} className="rounded-full border-2 border-ink px-3 py-1 font-bold hover:bg-paper"
                        onClick={() => act(() => setUserStatusAction(u.id, u.status === "blocked" ? "active" : "blocked"))}>
                        {u.status === "blocked" ? "Розблокувати" : "Заблокувати"}
                      </button>
                      <button type="button" disabled={pending} className="rounded-full border-2 border-ink bg-flamingo px-3 py-1 font-bold"
                        onClick={() => { if (confirm("Видалити акаунт і всі його дані назавжди?")) act(() => deleteUserAction(u.id)); }}>
                        Видалити
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-graphite">Нікого не знайдено</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
