"use client";

import { useActionState, useState } from "react";
import { reportAction, type ReportState } from "@/app/mozhlyvosti/actions";
import { keepValues } from "@/lib/keep-values";
import { REPORT_REASONS } from "@/lib/reports";
import { IconAlert } from "./icons";

export function ReportButton({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ReportState, FormData>(reportAction, { ok: false });

  if (state.ok) {
    return <p role="status" className="mt-4 rounded-2xl border-2 border-ink bg-lime p-4 font-semibold">Дякуємо! Ми перевіримо й виправимо.</p>;
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
        <IconAlert className="size-4" /> Повідомити про помилку
      </button>
    );
  }
  return (
    <form onSubmit={keepValues(action)} className="mt-4 space-y-3 rounded-2xl border-2 border-ink bg-paper p-4">
      <input type="hidden" name="slug" value={slug} />
      <fieldset>
        <legend className="font-bold">Що не так?</legend>
        <div className="mt-2 space-y-1">
          {Object.entries(REPORT_REASONS).map(([k, v]) => (
            <label key={k} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input type="radio" name="reason" value={k} required className="size-5 shrink-0 accent-ink" /> {v}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="text-sm font-bold">Деталі <span className="font-normal text-graphite">(необов’язково)</span></span>
        <textarea name="text" rows={3} maxLength={500} className="mt-1 block w-full rounded-xl border-2 border-ink bg-white px-3 py-2 text-base" />
      </label>
      <p className="text-sm text-graphite">Не пиши тут особисті дані: ми не відповідаємо на ці повідомлення, а лише виправляємо сторінку.</p>
      {state.error && <p role="alert" className="text-sm font-semibold text-[#B42318]">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="min-h-11 rounded-full border-2 border-ink bg-ink px-5 font-bold text-white">{pending ? "Надсилаємо…" : "Надіслати"}</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-full border-2 border-ink bg-white px-4 font-bold">Скасувати</button>
      </div>
    </form>
  );
}
