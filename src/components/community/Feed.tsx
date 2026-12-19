"use client";

import { useState, useTransition } from "react";
import { moreAction } from "@/app/kabinet/community-actions";
import type { Post } from "@/lib/community";
import { PostCard } from "./PostCard";

type Filter = Parameters<typeof moreAction>[0];

export function Feed({ posts, next, filter, now, empty }: { posts: Post[]; next: number | null; filter: Filter; now: string; empty: string }) {
  const [more, setMore] = useState<{ posts: Post[]; next: number | null } | null>(null);
  const [pending, start] = useTransition();
  // після оновлення сторінки перша частина нова, а довантажене лишається
  const first = new Set(posts.map((p) => p.id));
  const all = [...posts, ...(more?.posts.filter((p) => !first.has(p.id)) ?? [])];
  const cursor = more ? more.next : next;

  if (all.length === 0) return <p className="px-6 py-14 text-center text-lg text-graphite">{empty}</p>;
  return (
    <>
      <ul className="divide-y divide-line">
        {all.map((p) => <li key={p.id}><PostCard p={p} now={now} onDeleted={(id) => setMore((m) => m && { ...m, posts: m.posts.filter((x) => x.id !== id) })} /></li>)}
      </ul>
      {cursor !== null && (
        <button type="button" disabled={pending} className="flex min-h-14 w-full items-center justify-center border-t border-line font-bold hover:bg-paper"
          onClick={() => start(async () => { const r = await moreAction(filter, cursor); setMore((m) => ({ posts: [...(m?.posts ?? []), ...r.posts], next: r.next })); })}>
          {pending ? "Завантажуємо…" : "Показати ще"}
        </button>
      )}
    </>
  );
}
