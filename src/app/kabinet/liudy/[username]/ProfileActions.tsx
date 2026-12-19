"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { blockAction, followAction } from "../../community-actions";
import { ReportMenu } from "@/components/community/ReportMenu";
import { IconChat } from "@/components/icons";

export function ProfileActions({ username, following, blocked, canWrite, hasChat }: { username: string; following: boolean; blocked: boolean; canWrite: boolean; hasChat: boolean }) {
  const router = useRouter();
  const [report, setReport] = useState(false);
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  const quiet = "min-h-11 px-2 text-sm font-semibold text-graphite underline underline-offset-4 hover:text-ink";
  const block = (
    <button type="button" disabled={pending} className={blocked ? "app-btn" : quiet}
      onClick={() => { if (blocked || confirm(`Заблокувати @${username}? Ви не бачитимете дописів одне одного й не зможете листуватися.`)) act(() => blockAction(username, !blocked)); }}>
      {blocked ? "Розблокувати" : "Заблокувати"}
    </button>
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {!blocked && (
          <button type="button" disabled={pending} aria-pressed={following} onClick={() => act(() => followAction(username, !following))} className={`app-btn ${following ? "" : "app-btn-dark"}`}>
            {following ? "У підписках" : "Підписатися"}
          </button>
        )}
        {canWrite && <Link href={`/kabinet/povidomlennia/${username}`} className={"app-btn"}><IconChat className="size-5" /> Написати</Link>}
        {blocked && hasChat && <Link href={`/kabinet/povidomlennia/${username}`} className="app-btn"><IconChat className="size-5" /> Стара розмова</Link>}
        {blocked && block}
        <span className="-ml-2 flex">{!blocked && block}<button type="button" aria-expanded={report} onClick={() => setReport(!report)} className={quiet}>Поскаржитися</button></span>
      </div>
      {report && <ReportMenu kind="user" target={username} onClose={() => setReport(false)} />}
    </>
  );
}
