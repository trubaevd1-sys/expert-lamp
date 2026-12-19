"use client";

import { useState, useTransition } from "react";
import { setRemindersAction } from "../actions";

export function RemindersToggle({ initial, hasEmail, mailReady }: { initial: boolean; hasEmail: boolean; mailReady: boolean }) {
  const [on, setOn] = useState(initial);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  function change(next: boolean) {
    setOn(next);
    setMsg("");
    start(async () => {
      const r = await setRemindersAction(next).catch(() => ({ ok: false }));
      if (!r.ok) setOn(!next);
      setMsg(!r.ok ? "Не вдалося зберегти. Спробуй ще раз." : next ? "✓ Нагадування увімкнено" : "✓ Нагадування вимкнено");
    });
  }

  return (
    <div className="mt-3">
      <p className="max-w-2xl">Напишемо на пошту за тиждень і за день до дедлайну того, що ти зберіг(-ла) або додав(-ла) в трекер. Більше нічого не надсилаємо.</p>
      <label className={`mt-4 flex items-center gap-3 font-bold ${hasEmail ? "cursor-pointer" : "opacity-60"}`}>
        <input type="checkbox" checked={on} disabled={!hasEmail || pending} onChange={(e) => change(e.target.checked)} className="size-6 accent-ink" />
        Надсилати нагадування
      </label>
      {!hasEmail && <p className="mt-2 text-sm text-graphite">Ти входиш за номером телефону, тому писати нікуди. Замість цього додай дедлайн у календар на сторінці можливості.</p>}
      {hasEmail && !mailReady && <p className="mt-2 text-sm text-graphite">Пошту на сайті ще не підключено. Твій вибір збережемо, а листи почнуться, коли вона запрацює.</p>}
      <p role="status" className="mt-2 font-semibold">{msg}</p>
    </div>
  );
}
