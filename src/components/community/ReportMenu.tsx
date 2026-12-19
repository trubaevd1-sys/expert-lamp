"use client";

import { useState, useTransition } from "react";
import { reportContentAction } from "@/app/kabinet/community-actions";
import { CONTENT_REASONS } from "@/lib/community";

/** Скарга модераторам: причина в один дотик. */
export function ReportMenu({ kind, target, onClose }: { kind: "post" | "message" | "user"; target: string; onClose: () => void }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="relative z-10 mt-3 rounded-2xl border-2 border-ink bg-paper p-4 text-left text-ink">
      {msg ? (
        <p role="status" className="font-semibold">{msg}</p>
      ) : (
        <fieldset disabled={pending}>
          <legend className="font-bold">Що не так?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(CONTENT_REASONS).map(([k, v]) => (
              <button key={k} type="button" className="min-h-10 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold hover:bg-ember"
                onClick={() => start(async () => {
                  const r = await reportContentAction(kind, target, k).catch(() => ({ ok: false, error: "Не вдалося надіслати" }));
                  setMsg(r.ok ? "Дякуємо. Модератори перевірять. Автор не дізнається, хто поскаржився." : r.error ?? "Не вдалося надіслати");
                })}>
                {v}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-graphite">Є загроза життю? Телефонуй 112.</p>
        </fieldset>
      )}
      <button type="button" onClick={onClose} className="mt-2 min-h-10 text-sm font-semibold underline underline-offset-4">Закрити</button>
    </div>
  );
}
