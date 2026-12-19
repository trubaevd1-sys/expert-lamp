"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { joinAction } from "../community-actions";
import { Field, inputCls } from "@/components/Field";
import { refreshMe } from "@/lib/client-hooks";
import type { ActionResult } from "@/lib/community";
import { keepValues } from "@/lib/keep-values";

export function JoinForm({ young }: { young: boolean }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(async (p, fd) => {
    const r = await joinAction(p, fd);
    if (r.ok) { refreshMe(); router.replace("/kabinet/stichka"); }
    return r;
  }, { ok: false });
  return (
    <form onSubmit={keepValues(action)} className="mt-6 space-y-5 rounded-3xl border-2 border-ink bg-white p-5 md:p-6">
      <Field label="Юзернейм" name="username" error={state.error} hint="3–20 символів: латинські букви, цифри, «_». Не став сюди прізвище чи рік народження.">
        <input id="username" name="username" required maxLength={21} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="napryklad_tak" className={inputCls} aria-invalid={!!state.error} />
      </Field>
      <label className="flex gap-3">
        <input type="checkbox" name="rules" className="mt-1 size-5 shrink-0 accent-ink" />
        <span>Я приймаю <Link href="/umovy#spilnota" target="_blank" className="link-underline font-semibold">правила спільноти</Link>: без цькування, домагань, шахрайства й чужих особистих даних.</span>
      </label>
      {young && (
        <label className="flex gap-3">
          <input type="checkbox" name="guardian" className="mt-1 size-5 shrink-0 accent-ink" />
          <span>Мої батьки або опікуни знають, що я спілкуватимуся тут з іншими людьми, і не заперечують.</span>
        </label>
      )}
      <button type="submit" disabled={pending} className="btn-primary">{pending ? "Хвилинку…" : "Приєднатися"}</button>
    </form>
  );
}
