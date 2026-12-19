"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePostAction, likeAction } from "@/app/kabinet/community-actions";
import { Avatar } from "@/components/Avatar";
import { IconAlert, IconChat, IconHeart, IconTrash } from "@/components/icons";
import { timeAgo, type Post } from "@/lib/community";
import { ReportMenu } from "./ReportMenu";
import { RichText } from "./RichText";

export function PostCard({ p, now, main = false, line = false, onDeleted }: { p: Post; now: string; main?: boolean; line?: boolean; onDeleted?: (id: number) => void }) {
  const router = useRouter();
  const [like, setLike] = useState({ on: p.liked, n: p.likes });
  const [report, setReport] = useState(false);
  const [gone, setGone] = useState(false);
  const [pending, start] = useTransition();

  if (p.deleted || gone) {
    return <article className={`rounded-2xl border-2 border-dashed border-ink/40 p-4 text-graphite ${line ? "mb-2" : ""}`}>Цей допис недоступний</article>;
  }
  const a = p.author!;
  const url = `/kabinet/stichka/${p.id}`;

  function toggle() {
    const next = { on: !like.on, n: like.n + (like.on ? -1 : 1) };
    setLike(next);
    start(async () => {
      const r = await likeAction(p.id, next.on).catch(() => ({ ok: false }));
      if (!r.ok) setLike(like);
    });
  }
  function remove() {
    if (!confirm("Видалити допис?")) return;
    start(async () => {
      const r = await deletePostAction(p.id);
      if (!r.ok) return;
      setGone(true);
      onDeleted?.(p.id);
      if (main) router.replace("/kabinet/stichka");
      else router.refresh();
    });
  }

  const btn = "relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-bold hover:bg-paper";
  return (
    <article data-post={p.id} className={`relative rounded-3xl border-2 border-ink bg-white p-4 md:p-5 ${main ? "shadow-[5px_5px_0_#0A0A0A]" : "transition-shadow hover:shadow-[4px_4px_0_#0A0A0A]"} ${line ? "mb-2" : ""}`}>
      {!main && <Link href={url} aria-label={`Відкрити допис @${a.username}`} className="absolute inset-0 rounded-3xl" />}
      <div className="flex gap-3">
        <Link href={`/kabinet/liudy/${a.username}`} className="relative z-10 h-fit shrink-0 rounded-full" tabIndex={-1} aria-hidden>
          <Avatar src={a.avatar} initials={a.initials} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <Link href={`/kabinet/liudy/${a.username}`} className="relative z-10 break-all font-bold hover:underline">{a.username}</Link>
            <span className="text-sm text-graphite">{a.name} · <time dateTime={p.createdAt}>{timeAgo(p.createdAt, now)}</time></span>
            {p.hidden && <span className="tag bg-ember">Приховано до перевірки</span>}
          </p>
          <p className={`mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] ${main ? "text-xl" : "text-[1.05rem]"} [&_a]:relative [&_a]:z-10`}><RichText text={p.text} /></p>
          {p.opp && (
            <Link href={`/mozhlyvosti/${p.opp.slug}`} className="relative z-10 mt-3 block rounded-xl border-2 border-ink bg-lime px-3 py-2 font-bold hover:bg-lime-deep">
              <span className="block text-xs font-semibold">Про можливість</span>{p.opp.title}
            </Link>
          )}
          <div className="-ml-2.5 mt-2 flex flex-wrap items-center gap-1">
            <button type="button" aria-pressed={like.on} onClick={toggle} disabled={pending} className={btn}>
              <IconHeart className={`size-5 ${like.on ? "fill-flamingo" : ""}`} /> {like.n}<span className="sr-only"> уподобань</span>
            </button>
            <Link href={url} className={btn}><IconChat className="size-5" /> {p.replies}<span className="sr-only"> відповідей</span></Link>
            {p.mine
              ? <button type="button" onClick={remove} disabled={pending} className={`${btn} ml-auto text-graphite`}><IconTrash className="size-4" /><span className="sr-only">Видалити допис</span></button>
              : <button type="button" onClick={() => setReport(!report)} aria-expanded={report} className={`${btn} ml-auto text-graphite`}><IconAlert className="size-4" /><span className="sr-only">Поскаржитися на допис</span></button>}
          </div>
          {report && <ReportMenu kind="post" target={String(p.id)} onClose={() => setReport(false)} />}
        </div>
      </div>
    </article>
  );
}
