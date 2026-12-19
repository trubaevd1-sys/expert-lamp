"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clearProfileAction, hidePostAction, setContentReportDoneAction, setUserStatusAction } from "../actions";

/** clear — що є в профілі автора й можна прибрати (лише для скарг на профіль). */
export function ModerationButtons({ kind, targetId, authorId, hidden, blocked, handled, clear }: { kind: "post" | "message" | "user"; targetId: string; authorId: string | null; hidden: boolean | null; blocked: boolean; handled: boolean; clear: { avatar: boolean; bio: boolean } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await fn(); setMsg(r.ok ? "" : r.error ?? "Помилка"); router.refresh(); });
  const cls = "min-h-11 rounded-full border-2 border-ink bg-white px-4 font-bold hover:bg-lime";
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {hidden !== null && <button type="button" disabled={pending} className={cls} onClick={() => act(() => hidePostAction(Number(targetId), !hidden))}>{hidden ? "Повернути допис" : "Сховати допис"}</button>}
      {authorId && clear.avatar && <button type="button" disabled={pending} className={cls} onClick={() => act(() => clearProfileAction(authorId, "avatar"))}>Прибрати фото</button>}
      {authorId && clear.bio && <button type="button" disabled={pending} className={cls} onClick={() => act(() => clearProfileAction(authorId, "bio"))}>Очистити «Про себе»</button>}
      {authorId && (
        <button type="button" disabled={pending} className={cls}
          onClick={() => { if (blocked || confirm("Заблокувати автора? Він не зможе увійти, а його дописи зникнуть.")) act(() => setUserStatusAction(authorId, blocked ? "active" : "blocked")); }}>
          {blocked ? "Розблокувати автора" : "Заблокувати автора"}
        </button>
      )}
      <button type="button" disabled={pending} className={cls} onClick={() => act(() => setContentReportDoneAction(kind, targetId, !handled))}>{handled ? "Відкрити знову" : "Опрацьовано"}</button>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
    </div>
  );
}
