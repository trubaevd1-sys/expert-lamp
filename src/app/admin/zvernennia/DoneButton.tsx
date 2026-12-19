"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setReportDoneAction } from "../actions";

export function DoneButton({ id, done }: { id: number; done: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className="min-h-11 rounded-full border-2 border-ink bg-white px-4 font-bold hover:bg-lime"
      onClick={() => start(async () => { await setReportDoneAction(id, !done); router.refresh(); })}>
      {done ? "Відкрити знову" : "Опрацьовано"}
    </button>
  );
}
