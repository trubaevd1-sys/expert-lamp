"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { leaveAction, renameAction, setDmPolicyAction } from "../community-actions";
import { Field, inputCls } from "@/components/Field";
import { refreshMe } from "@/lib/client-hooks";
import { DM_POLICIES, type ActionResult, type DmPolicy } from "@/lib/community";
import { keepValues } from "@/lib/keep-values";

export function CommunitySettings({ username, policy, children }: { username: string; policy: DmPolicy; children: React.ReactNode }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(async (p, fd) => {
    const r = await renameAction(p, fd);
    if (r.ok) { refreshMe(); router.refresh(); }
    return r;
  }, { ok: false });
  const [dm, setDm] = useState(policy);
  const [msg, setMsg] = useState("");
  const [busy, start] = useTransition();
  return (
    <div className="mt-6 space-y-6">
      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-6">
        <form onSubmit={keepValues(action)} className="space-y-4">
          <Field label="Юзернейм" name="username" error={state.error} hint="Змінити можна раз на 14 днів.">
            <input id="username" name="username" defaultValue={username} required maxLength={21} autoComplete="off" autoCapitalize="none" spellCheck={false} className={inputCls} aria-invalid={!!state.error} />
          </Field>
          <div className="flex items-center gap-3"><button type="submit" disabled={pending} className="min-h-12 rounded-full border-2 border-ink bg-lime px-5 font-bold">Зберегти</button><p role="status" className="font-semibold">{state.ok && "✓ Збережено"}</p></div>
        </form>
      </section>
      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-6">
        <fieldset disabled={busy}>
          <legend className="font-display text-2xl font-black italic">Хто може написати мені першим</legend>
          <div className="mt-3 space-y-1">
            {(Object.entries(DM_POLICIES) as [DmPolicy, string][]).map(([k, v]) => (
              <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
                <input type="radio" name="dm" value={k} checked={dm === k} className="size-5 accent-ink"
                  onChange={() => { setDm(k); setMsg(""); start(async () => { const r = await setDmPolicyAction(k).catch(() => ({ ok: false })); setMsg(r.ok ? "✓ Збережено" : "Не вдалося зберегти"); if (!r.ok) setDm(policy); }); }} /> {v}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-2 text-sm text-graphite">Нова розмова завжди починається із запиту. Дорослі (18+) і неповнолітні не можуть почати розмову між собою.</p>
        <p role="status" className="mt-2 font-semibold">{msg}</p>
      </section>
      {children}
      <section className="rounded-3xl border-2 border-ink bg-white p-5 md:p-6">
        <h2 className="text-2xl">Вийти зі спільноти</h2>
        <p className="mt-2">Видалимо твої дописи, вподобання, підписки й усі розмови. Кабінет, збережене й трекер лишаться.</p>
        <button type="button" disabled={busy} className="mt-4 min-h-12 rounded-full border-2 border-ink bg-flamingo px-5 font-bold"
          onClick={() => { if (confirm("Видалити всі твої дописи й розмови назавжди?")) start(async () => { await leaveAction(); refreshMe(); router.replace("/kabinet"); }); }}>
          Вийти зі спільноти
        </button>
      </section>
    </div>
  );
}
