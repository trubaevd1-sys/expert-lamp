"use client";

import { keepValues } from "@/lib/keep-values";
import Link from "next/link";
import { useActionState, useState } from "react";
import { onboardAction, type FormState } from "../actions";
import { Field, inputCls } from "@/components/Field";
import { GUARDIAN_AGE, MIN_AGE, ageOn } from "@/lib/age";
import { IconArrow } from "@/components/icons";

export function OnboardForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(onboardAction, { ok: false });
  const [birth, setBirth] = useState("");
  const fe = state.fieldErrors ?? {};
  const age = /^\d{4}-\d{2}-\d{2}$/.test(birth) ? ageOn(birth, today) : null;
  const needGuardian = age !== null && age >= MIN_AGE && age < GUARDIAN_AGE;

  return (
    <form onSubmit={keepValues(action)} className="space-y-6" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Ім’я" name="firstName" error={fe.firstName}>
          <input id="firstName" name="firstName" autoComplete="given-name" required maxLength={40} className={inputCls} aria-invalid={!!fe.firstName} />
        </Field>
        <Field label="Прізвище" name="lastName" error={fe.lastName} optional>
          <input id="lastName" name="lastName" autoComplete="family-name" maxLength={40} className={inputCls} />
        </Field>
      </div>
      <Field
        label="Дата народження"
        name="birthDate"
        error={fe.birthDate}
        hint="Потрібна, щоб показувати можливості саме для твого віку. Інші користувачі її не бачать."
      >
        <input
          id="birthDate" name="birthDate" type="date" required max={today} min="1920-01-01"
          value={birth} onChange={(e) => setBirth(e.target.value)}
          autoComplete="bday" className={inputCls} aria-invalid={!!fe.birthDate}
          aria-describedby={fe.birthDate ? "birthDate-error" : "birthDate-hint"}
        />
      </Field>
      {age !== null && age < MIN_AGE && (
        <p className="rounded-xl border-2 border-ink bg-flamingo p-4 font-semibold" role="status">
          Акаунт можна створити з {MIN_AGE} років. Каталог і збережене працюють і без нього.
        </p>
      )}

      <fieldset className="space-y-3 rounded-2xl border-2 border-ink bg-paper p-4">
        <legend className="px-1 font-bold">Згода</legend>
        <label className="flex gap-3">
          <input type="checkbox" name="terms" className="mt-1 size-5 shrink-0 accent-ink" aria-invalid={!!fe.terms} />
          <span>
            Я прочитав(-ла) і приймаю <Link href="/umovy" target="_blank" className="link-underline font-semibold">Умови користування</Link> та{" "}
            <Link href="/pryvatnist" target="_blank" className="link-underline font-semibold">Політику конфіденційності</Link>.
          </span>
        </label>
        {fe.terms && <p role="alert" className="text-sm font-semibold text-[#B42318]">{fe.terms}</p>}
        {needGuardian && (
          <>
            <label className="flex gap-3">
              <input type="checkbox" name="guardian" className="mt-1 size-5 shrink-0 accent-ink" aria-invalid={!!fe.guardian} />
              <span>
                Мені менше {GUARDIAN_AGE}. Мої батьки або опікуни знають, що я створюю акаунт, і не заперечують.
              </span>
            </label>
            {fe.guardian && <p role="alert" className="text-sm font-semibold text-[#B42318]">{fe.guardian}</p>}
          </>
        )}
      </fieldset>

      <button type="submit" className="btn-primary w-full justify-center sm:w-auto" disabled={pending}>
        {pending ? "Зберігаємо…" : "Готово, до кабінету"} <IconArrow />
      </button>
    </form>
  );
}
