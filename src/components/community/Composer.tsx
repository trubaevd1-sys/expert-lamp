"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { postAction } from "@/app/kabinet/community-actions";
import { Avatar } from "@/components/Avatar";
import { useMe } from "@/lib/client-hooks";
import { POST_MAX } from "@/lib/community";

export function Composer({ parentId, opp, placeholder }: { parentId?: number; opp?: { slug: string; title: string }; placeholder: string }) {
  const router = useRouter();
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const me = useMe();
  const left = POST_MAX - text.length;

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || pending) return;
    setError("");
    start(async () => {
      const r = await postAction({ text, parentId, slug: opp?.slug }).catch(() => ({ ok: false, error: "Не вдалося опублікувати. Перевір інтернет." }));
      if (!r.ok) return setError(r.error ?? "Не вдалося опублікувати");
      setText("");
      router.refresh();
    });
  }
  return (
    <form onSubmit={send} className="flex gap-3 border-b border-line px-5 py-4 md:px-7">
      <Avatar src={me?.avatar ?? null} initials={me?.initials ?? ""} size={44} />
      <div className="min-w-0 flex-1">
      {opp && <p className="mb-3 rounded-2xl border border-line border-l-[6px] border-l-lime px-4 py-2.5 font-bold"><span className="block text-xs font-semibold">Допис про можливість</span>{opp.title}</p>}
      <label htmlFor={id} className="sr-only">{placeholder}</label>
      <textarea id={id} name="post" value={text} onChange={(e) => setText(e.target.value)} maxLength={POST_MAX} rows={2} placeholder={placeholder}
        aria-describedby={error ? `${id}-e` : undefined} className="block w-full field-sizing-content max-h-80 min-h-16 resize-none rounded-lg bg-transparent pt-2 text-lg placeholder:text-graphite" />
      {error && <p id={`${id}-e`} role="alert" className="mt-2 font-semibold text-[#B42318]">{error}</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm text-graphite">{left < 100 ? `Лишилось ${left}` : "Без телефонів і адрес"}</p>
        <button type="submit" disabled={pending || !text.trim()} className="app-btn app-btn-lime">
          {pending ? "Публікуємо…" : parentId ? "Відповісти" : "Опублікувати"}
        </button>
      </div>
      </div>
    </form>
  );
}
