"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteAccountAction, logoutEverywhereAction, type FormState } from "../actions";
import { logoutAction } from "@/app/uviyty/actions";
import { forgetMe } from "@/lib/client-hooks";
import { IconLogout, IconTrash } from "@/components/icons";

export function LogoutButtons() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" disabled={pending} className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink bg-white px-5 font-bold hover:bg-lime"
        onClick={() => start(async () => { await logoutAction(); forgetMe(); router.replace("/"); router.refresh(); })}>
        <IconLogout className="size-5" /> Вийти
      </button>
      <button type="button" disabled={pending} className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink bg-white px-5 font-bold hover:bg-lime"
        onClick={() => start(async () => { await logoutEverywhereAction(); setMsg("Готово: інші пристрої відключено."); router.refresh(); })}>
        Вийти на всіх інших пристроях
      </button>
      {msg && <p role="status" className="w-full font-semibold">{msg}</p>}
    </div>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (p, fd) => {
    const r = await deleteAccountAction(p, fd);
    if (r.ok) {
      forgetMe();
      router.replace("/");
      router.refresh();
    }
    return r;
  }, { ok: false });

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink bg-flamingo px-5 font-bold">
        <IconTrash className="size-5" /> Видалити акаунт
      </button>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-2xl border-2 border-ink bg-flamingo p-4">
      <p className="font-bold">Це назавжди. Ми видалимо профіль, фото, збережене, трекер і всі сесії.</p>
      <label className="block">
        <span className="text-sm font-semibold">Напиши <b>ВИДАЛИТИ</b>, щоб підтвердити</span>
        <input name="confirm" autoComplete="off" className="mt-1 block min-h-12 w-full rounded-xl border-2 border-ink bg-white px-3" />
      </label>
      {state.error && <p role="alert" className="font-semibold text-[#7A0F0F]">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="min-h-12 rounded-full border-2 border-ink bg-ink px-5 font-bold text-white">
          {pending ? "Видаляємо…" : "Видалити назавжди"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-12 rounded-full border-2 border-ink bg-white px-5 font-bold">Скасувати</button>
      </div>
    </form>
  );
}
