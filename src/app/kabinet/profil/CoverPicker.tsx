"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setCoverAction } from "../actions";
import { COVERS, type Cover } from "@/lib/community";

export function CoverPicker({ initial }: { initial: Cover }) {
  const router = useRouter();
  const [cover, setCover] = useState(initial);
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-graphite">Колір профілю</legend>
      <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-3">
        {(Object.entries(COVERS) as [Cover, (typeof COVERS)[Cover]][]).map(([k, c]) => (
          <label key={k} className="cursor-pointer text-center text-sm font-medium">
            <input type="radio" name="cover" value={k} checked={cover === k} className="peer sr-only"
              onChange={() => { const old = cover; setCover(k); setMsg(""); start(async () => { const r = await setCoverAction(k).catch(() => ({ ok: false })); if (r.ok) router.refresh(); else setCover(old); setMsg(r.ok ? "✓ Колір збережено" : "Не вдалося зберегти"); }); }} />
            <span className="mb-1 block rounded-2xl border-2 border-transparent p-1 peer-checked:border-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"><span className={`block h-12 w-14 sm:w-16 rounded-xl ${c.cls}`} /></span>
            {c.label}
          </label>
        ))}
      </div>
      <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>
    </fieldset>
  );
}
