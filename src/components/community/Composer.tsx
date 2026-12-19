"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { postAction } from "@/app/kabinet/community-actions";
import { POST_MAX } from "@/lib/community";

export function Composer({ parentId, opp, placeholder }: { parentId?: number; opp?: { slug: string; title: string }; placeholder: string }) {
  const router = useRouter();
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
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
    <form onSubmit={send} className="rounded-3xl border-2 border-ink bg-white p-4 md:p-5">
      {opp && <p className="mb-3 rounded-xl border-2 border-ink bg-lime px-3 py-2 font-bold"><span className="block text-xs font-semibold">Допис про можливість</span>{opp.title}</p>}
      <label htmlFor={id} className="sr-only">{placeholder}</label>
      <textarea id={id} name="post" value={text} onChange={(e) => setText(e.target.value)} maxLength={POST_MAX} rows={3} placeholder={placeholder}
        aria-describedby={error ? `${id}-e` : undefined} className="block w-full resize-y rounded-xl border-2 border-ink/30 bg-white px-3 py-2 text-lg placeholder:text-graphite focus:border-ink" />
      {error && <p id={`${id}-e`} role="alert" className="mt-2 font-semibold text-[#B42318]">{error}</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm text-graphite">{left < 100 ? `Лишилось ${left}` : "Без телефонів, адрес і документів"}</p>
        <button type="submit" disabled={pending || !text.trim()} className="min-h-11 rounded-full border-2 border-ink bg-lime px-5 font-bold disabled:bg-paper disabled:text-graphite">
          {pending ? "Публікуємо…" : parentId ? "Відповісти" : "Опублікувати"}
        </button>
      </div>
    </form>
  );
}
