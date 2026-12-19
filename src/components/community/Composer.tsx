"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { postAction } from "@/app/kabinet/community-actions";
import { Avatar } from "@/components/Avatar";
import { IconTeam } from "@/components/icons";
import { useMe } from "@/lib/client-hooks";
import { POST_MAX, ROLES_MAX, type Skill } from "@/lib/community";
import { SkillChips } from "./SkillChips";

/** Поки поле не чіпали — один рядок; кнопки з'являються, коли людина почала писати. */
export function Composer({ parentId, opp, placeholder, forTeam = false }: { parentId?: number; forTeam?: boolean; opp?: { slug: string; title: string }; placeholder: string }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [team, setTeam] = useState(forTeam);
  const [roles, setRoles] = useState<Skill[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const me = useMe();
  const left = POST_MAX - text.length;

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || pending) return;
    setError("");
    start(async () => {
      const r = await postAction({ text, parentId, slug: opp?.slug, team, roles }).catch(() => ({ ok: false, error: "Не вдалося опублікувати. Перевір інтернет." }));
      if (!r.ok) return setError(r.error ?? "Не вдалося опублікувати");
      setText("");
      setTeam(forTeam);
      setRoles([]);
      setOpen(false);
      router.refresh();
    });
  }
  return (
    <form onSubmit={send} className="flex gap-3 border-b border-line px-5 py-4 md:px-7">
      <Avatar src={me?.avatar ?? null} initials={me?.initials ?? ""} size={44} />
      <div className="min-w-0 flex-1">
        {opp && <p className="mb-2 rounded-2xl border-l-[6px] border-l-lime bg-paper px-4 py-3 font-bold"><span className="block text-xs font-semibold">Допис про можливість</span>{opp.title}</p>}
        <label htmlFor={id} className="sr-only">{placeholder}</label>
        <textarea id={id} name="post" value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setOpen(true)} maxLength={POST_MAX} rows={1} placeholder={placeholder}
          aria-describedby={error ? `${id}-e` : undefined} className={`block max-h-80 w-full resize-none border-b-2 border-transparent bg-transparent py-2 text-lg [field-sizing:content] placeholder:text-graphite focus:border-ink focus-visible:shadow-none focus-visible:outline-none ${open ? "min-h-20" : "min-h-11"}`} />
        {error && <p id={`${id}-e`} role="alert" className="mt-2 font-semibold text-danger">{error}</p>}
        {open && team && !parentId && (
          <fieldset className="mt-2">
            <legend className="mb-2 text-sm font-semibold text-graphite">Кого шукаєш? До {ROLES_MAX}</legend>
            <SkillChips name="roles" value={roles} onChange={setRoles} max={ROLES_MAX} />
          </fieldset>
        )}
        {open && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {!parentId && (
              <label className="cursor-pointer">
                <input type="checkbox" name="team" checked={team} onChange={(e) => setTeam(e.target.checked)} className="peer sr-only" />
                <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-edge px-4 text-sm font-semibold peer-checked:border-flamingo peer-checked:bg-flamingo peer-checked:text-[#0a0a0a] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"><IconTeam className="size-5" /> Шукаю команду</span>
              </label>
            )}
            <p className="text-sm text-graphite">{left < 100 ? `Лишилось ${left}` : "Без телефонів і адрес"}</p>
            <button type="submit" disabled={pending || !text.trim()} className="app-btn app-btn-lime ml-auto">
              {pending ? "Публікуємо…" : parentId ? "Відповісти" : "Опублікувати"}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
