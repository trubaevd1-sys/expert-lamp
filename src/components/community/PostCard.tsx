"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePostAction, likeAction, teamFoundAction } from "@/app/kabinet/community-actions";
import { Avatar } from "@/components/Avatar";
import { IconAlert, IconChat, IconCheck, IconHeart, IconTeam, IconTrash } from "@/components/icons";
import { useMe } from "@/lib/client-hooks";
import { SKILLS, timeAgo, type Post } from "@/lib/community";
import { ReportMenu } from "./ReportMenu";
import { RichText } from "./RichText";

export function PostCard({ p, now, main = false, line = false, onDeleted }: { p: Post; now: string; main?: boolean; line?: boolean; onDeleted?: (id: number) => void }) {
  const router = useRouter();
  const me = useMe();
  const [like, setLike] = useState({ on: p.liked, n: p.likes });
  const [found, setFound] = useState(p.found);
  const [report, setReport] = useState(false);
  const [gone, setGone] = useState(false);
  const [pending, start] = useTransition();

  if (p.deleted || gone) {
    return <article className="px-5 py-4 text-graphite md:px-7">Цей допис недоступний</article>;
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
  function toggleFound() {
    setFound(!found);
    start(async () => {
      const r = await teamFoundAction(p.id, !found).catch(() => ({ ok: false }));
      if (!r.ok) setFound(found);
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

  const btn = "relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-graphite hover:bg-ink/5 hover:text-ink";
  return (
    <article data-post={p.id} className={`relative px-5 md:px-7 ${line ? "pt-4" : "py-4"} ${main ? "" : "transition-colors hover:bg-paper/60"}`}>
      {!main && <Link href={url} aria-label={`Відкрити допис @${a.username}`} className="absolute inset-0" />}
      <div className="flex gap-3">
        <div className="flex shrink-0 flex-col items-center">
          <Link href={`/kabinet/liudy/${a.username}`} className="relative z-10 h-fit rounded-full" tabIndex={-1} aria-hidden>
            <Avatar src={a.avatar} initials={a.initials} size={44} />
          </Link>
          {line && <span aria-hidden className="mt-2 w-0.5 flex-1 rounded-full bg-line" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <Link href={`/kabinet/liudy/${a.username}`} className="relative z-10 break-all font-bold hover:underline">{a.username}</Link>
            <span className="text-sm text-graphite"><time dateTime={p.createdAt}>{timeAgo(p.createdAt, now)}</time></span>
            {p.team && <span className={`tag ${found ? "bg-paper text-graphite" : "bg-flamingo"}`}>{found ? "Команду зібрано" : "Шукає команду"}</span>}
            {p.hidden && <span className="tag bg-ember">Приховано до перевірки</span>}
          </p>
          <p className={`mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere] ${main ? "text-xl" : "text-[1.05rem]"} [&_a]:relative [&_a]:z-10`}><RichText text={p.text} /></p>
          {p.roles.length > 0 && (
            <ul aria-label="Кого шукає" className="mt-2.5 flex flex-wrap gap-1.5">
              {p.roles.map((r) => {
                const fit = !p.mine && me?.skills.includes(r);
                return <li key={r} className={`tag ${fit ? "bg-lime" : "bg-paper font-semibold"}`}>{SKILLS[r]}{fit && <span className="sr-only"> — це ти вмієш</span>}</li>;
              })}
            </ul>
          )}
          {p.opp && (
            <Link href={`/mozhlyvosti/${p.opp.slug}`} className="relative z-10 mt-3 block rounded-2xl border-l-[6px] border-l-lime bg-paper px-4 py-3 font-bold hover:underline">
              <span className="block text-xs font-medium text-graphite">Про можливість</span>{p.opp.title}
            </Link>
          )}
          {p.team && p.mine && <button type="button" onClick={toggleFound} disabled={pending} className="app-btn relative z-10 mt-3">{!found && <IconCheck className="size-5" />} {found ? "Шукати ще" : "Команду зібрано"}</button>}
          {/* авторові не завжди можна написати — тоді відгук іде відповіддю під дописом */}
          {p.team && !p.mine && !found && (p.canWrite || !main) && (
            <Link href={p.canWrite ? `/kabinet/povidomlennia/${a.username}?dopys=${p.id}` : url} className="app-btn app-btn-dark relative z-10 mt-3"><IconTeam className="size-5" /> Відгукнутися</Link>
          )}
          <div className="-ml-2.5 mt-1.5 flex flex-wrap items-center gap-1">
            <button type="button" aria-pressed={like.on} onClick={toggle} disabled={pending} className={btn}>
              <IconHeart className={`size-5 ${like.on ? "fill-flamingo text-ink" : ""}`} /> {like.n}<span className="sr-only"> уподобань</span>
            </button>
            <Link href={url} className={btn}><IconChat className="size-5" /> {p.replies}<span className="sr-only"> відповідей</span></Link>
            {p.mine
              ? <button type="button" onClick={remove} disabled={pending} className={`${btn} ml-auto`}><IconTrash className="size-4" /><span className="sr-only">Видалити допис</span></button>
              : <button type="button" onClick={() => setReport(!report)} aria-expanded={report} className={`${btn} ml-auto`}><IconAlert className="size-4" /><span className="sr-only">Поскаржитися на допис</span></button>}
          </div>
          {report && <ReportMenu kind="post" target={String(p.id)} onClose={() => setReport(false)} />}
        </div>
      </div>
    </article>
  );
}
