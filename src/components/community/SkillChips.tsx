"use client";

import { SKILLS, type Skill } from "@/lib/community";

/** Вибір навичок кнопками-перемикачами: «Що я вмію» у профілі й «Кого шукаю» в дописі. */
export function SkillChips({ name, value, onChange, max = Infinity }: { name: string; value: Skill[]; onChange: (v: Skill[]) => void; max?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {(Object.entries(SKILLS) as [Skill, string][]).map(([k, label]) => {
        const on = value.includes(k);
        return (
          <label key={k} className="cursor-pointer">
            <input type="checkbox" name={name} value={k} checked={on} disabled={!on && value.length >= max} onChange={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])} className="peer sr-only" />
            <span className="inline-flex min-h-10 items-center rounded-full border border-edge bg-white px-3.5 text-sm font-medium peer-checked:border-lime peer-checked:bg-lime peer-checked:font-bold peer-checked:text-[#0a0a0a] peer-disabled:opacity-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">{label}</span>
          </label>
        );
      })}
    </div>
  );
}
