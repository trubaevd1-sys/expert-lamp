"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { blockAction, followAction } from "../../community-actions";
import { ReportMenu } from "@/components/community/ReportMenu";
import { IconChat } from "@/components/icons";

export function ProfileActions({ username, following, blocked, canWrite }: { username: string; following: boolean; blocked: boolean; canWrite: boolean }) {
  const router = useRouter();
  const [report, setReport] = useState(false);
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  const cls = "inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink px-5 font-bold";
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {!blocked && (
          <button type="button" disabled={pending} aria-pressed={following} onClick={() => act(() => followAction(username, !following))} className={`${cls} ${following ? "bg-white" : "bg-ink text-white"}`}>
            {following ? "Ти підписаний(-а)" : "Підписатися"}
          </button>
        )}
        {canWrite && <Link href={`/kabinet/povidomlennia/${username}`} className={`${cls} bg-white hover:bg-paper`}><IconChat className="size-5" /> Написати</Link>}
        <button type="button" disabled={pending} className={`${cls} bg-white hover:bg-flamingo`}
          onClick={() => { if (blocked || confirm(`Заблокувати @${username}? Ви не бачитимете дописів і повідомлень одне одного.`)) act(() => blockAction(username, !blocked)); }}>
          {blocked ? "Розблокувати" : "Заблокувати"}
        </button>
        <button type="button" aria-expanded={report} onClick={() => setReport(!report)} className={`${cls} bg-white hover:bg-ember`}>Поскаржитися</button>
      </div>
      {report && <ReportMenu kind="user" target={username} onClose={() => setReport(false)} />}
    </>
  );
}
