"use client";

import { keepValues } from "@/lib/keep-values";
import { useActionState, useState } from "react";
import { profileAction, type FormState } from "../actions";
import { Field, inputCls } from "@/components/Field";
import { GENDERS, REGIONS } from "@/lib/age";
import { SkillChips } from "@/components/community/SkillChips";
import { refreshMe } from "@/lib/client-hooks";
import type { Skill } from "@/lib/community";

type P = {
  firstName: string; lastName: string; bio: string; gender: string | null; region: string | null;
  birthDate: string | null; interests: string[]; skills: Skill[];
};

export function ProfileForm({ p, directions, today }: { p: P; directions: { slug: string; title: string }[]; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await profileAction(prev, fd);
    if (r.ok) refreshMe();
    return r;
  }, { ok: false });
  const [bio, setBio] = useState(p.bio);
  const [skills, setSkills] = useState(p.skills);
  const fe = state.fieldErrors ?? {};

  return (
    <form onSubmit={keepValues(action)} className="space-y-6" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Ім’я" name="firstName" error={fe.firstName}>
          <input id="firstName" name="firstName" defaultValue={p.firstName} required maxLength={40} autoComplete="given-name" className={inputCls} aria-invalid={!!fe.firstName} />
        </Field>
        <Field label="Прізвище" name="lastName" error={fe.lastName} optional>
          <input id="lastName" name="lastName" defaultValue={p.lastName} maxLength={40} autoComplete="family-name" className={inputCls} />
        </Field>
        <Field label="Дата народження" name="birthDate" error={fe.birthDate} hint="Інші користувачі не бачать. Використовуємо для підбору за віком.">
          <input id="birthDate" name="birthDate" type="date" defaultValue={p.birthDate ?? ""} max={today} required className={inputCls} aria-invalid={!!fe.birthDate} />
        </Field>
        <Field label="Область" name="region" optional>
          <select id="region" name="region" defaultValue={p.region ?? ""} className={inputCls}>
            <option value="">Не вказано</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </Field>
      </div>

      <fieldset>
        <legend className="font-bold">Стать <span className="font-normal text-graphite">(необов’язково)</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.entries(GENDERS).map(([k, v]) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="gender" value={k} defaultChecked={p.gender === k} className="peer sr-only" />
              <span className="inline-flex min-h-11 items-center rounded-full border border-edge bg-white px-4 font-medium peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                {v}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Про себе" name="bio" error={fe.bio} optional hint={`${bio.length}/300 · Що тобі цікаво, чим займаєшся. Не пиши адресу, школу чи телефон.`}>
        <textarea id="bio" name="bio" rows={4} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} className={`${inputCls} py-3`} />
      </Field>

      <fieldset id="vmiiu" className="scroll-mt-24">
        <legend className="font-bold">Що ти вмієш</legend>
        <p className="mb-3 text-sm text-graphite">Бачать учасники спільноти. За цим підберемо команди, яким потрібні твої навички.</p>
        <SkillChips name="skills" value={skills} onChange={setSkills} />
      </fieldset>

      <fieldset id="interesy" className="scroll-mt-24">
        <legend className="font-bold">Що тобі цікаво</legend>
        <p className="text-sm text-graphite">За цим підберемо можливості в кабінеті.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {directions.map((d) => (
            <label key={d.slug} className="cursor-pointer">
              <input type="checkbox" name="interests" value={d.slug} defaultChecked={p.interests.includes(d.slug)} className="peer sr-only" />
              <span className="inline-flex min-h-10 items-center rounded-full border border-edge bg-white px-3.5 text-sm font-medium peer-checked:border-lime peer-checked:bg-lime peer-checked:font-bold peer-checked:text-[#0a0a0a] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                {d.title}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Зберігаємо…" : "Зберегти"}</button>
        <p role="status" className="font-semibold">{state.ok ? "✓ " + state.message : state.fieldErrors ? "Перевір поля вище" : ""}</p>
      </div>
    </form>
  );
}
