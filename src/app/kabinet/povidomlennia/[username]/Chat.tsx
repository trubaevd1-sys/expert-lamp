"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { answerRequestAction, blockAction, sendMessageAction } from "../../community-actions";
import { Avatar } from "@/components/Avatar";
import { ReportMenu } from "@/components/community/ReportMenu";
import { IconArrow, IconSend } from "@/components/icons";
import { refreshUnread, useHydrated } from "@/lib/client-hooks";
import { MESSAGE_MAX, type ChatState, type Message, type Person } from "@/lib/community";

const POLL_MS = 4000;
const clock = (iso: string) => new Date(iso).toLocaleString("uk-UA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function Chat({ person, initial, initialState }: { person: Person; initial: Message[]; initialState: ChatState }) {
  const router = useRouter();
  const hydrated = useHydrated(); // час показуємо в поясі людини, тому тільки в браузері
  const [messages, setMessages] = useState(initial);
  const [state, setState] = useState(initialState);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const lastId = useRef(0); // перший запит забирає все й позначає прочитаним
  const box = useRef<HTMLDivElement>(null);
  const url = `/api/povidomlennia/${person.username}`;

  const load = useCallback(async () => {
    const r = await fetch(`${url}?after=${lastId.current}`, { cache: "no-store" });
    if (!r.ok) return setState("closed");
    const j: { messages: Message[]; state: ChatState } = await r.json();
    setState(j.state);
    if (j.messages.length === 0) return;
    lastId.current = Math.max(lastId.current, j.messages[j.messages.length - 1].id);
    setMessages((old) => {
      const have = new Set(old.map((m) => m.id));
      const fresh = j.messages.filter((m) => !have.has(m.id));
      return fresh.length ? [...old, ...fresh].sort((a, b) => a.id - b.id) : old;
    });
    refreshUnread();
  }, [url]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, stop = false;
    const tick = async () => {
      if (document.visibilityState === "visible") await load().catch(() => {});
      if (!stop) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [load]);

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [messages.length]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await sendMessageAction(person.username, text);
      if (r.ok) setText("");
      else setError(r.error ?? "Не надіслано");
      await load();
    } catch {
      setError("Не надіслано. Перевір інтернет.");
    } finally {
      setBusy(false);
    }
  }
  async function answer(accept: boolean) {
    setBusy(true);
    const r = await answerRequestAction(person.username, accept).catch(() => ({ ok: false, error: "Не вдалося. Спробуй ще раз." }));
    setBusy(false);
    if (!r.ok) return setError(r.error ?? "Не вдалося");
    refreshUnread();
    if (accept) setState("open");
    else router.replace("/kabinet/povidomlennia");
  }
  async function block() {
    if (!confirm(`Заблокувати @${person.username}? Ви не бачитимете дописів і повідомлень одне одного.`)) return;
    await blockAction(person.username, true);
    router.replace("/kabinet/povidomlennia");
  }

  const canType = state === "none" || state === "open";
  return (
    <section aria-label={`Розмова з @${person.username}`} className="flex h-[calc(100dvh-8rem-2px)] min-h-[26rem] flex-col md:h-[calc(100dvh-8.5rem-4px)] lg:h-[calc(100dvh-9.5rem)]">
      <header className="flex flex-wrap items-center gap-x-1 border-b border-line py-2 pl-2 pr-4">
        <Link href="/kabinet/povidomlennia" aria-label="Усі розмови" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-paper"><IconArrow className="size-5 rotate-180" /></Link>
        <Link href={`/kabinet/liudy/${person.username}`} data-chat-person className="flex min-w-0 shrink grow basis-[calc(100%-3.5rem)] items-center gap-3 sm:basis-0">
          <Avatar src={person.avatar} initials={person.initials} size={44} />
          <span className="min-w-0"><b className="block break-all leading-tight">{person.username}</b><span className="text-sm text-graphite">{person.name}</span></span>
        </Link>
        <button type="button" onClick={() => setReport(report === "user" ? null : "user")} className="ml-11 min-h-11 px-2 text-sm font-medium text-graphite underline underline-offset-4 hover:text-ink sm:ml-0">Поскаржитися</button>
        <button type="button" onClick={block} className="min-h-11 px-2 text-sm font-medium text-graphite underline underline-offset-4 hover:text-ink">Заблокувати</button>
      </header>
      {report === "user" && <div className="px-4"><ReportMenu kind="user" target={person.username} onClose={() => setReport(null)} /></div>}

      <div ref={box} role="log" aria-label="Повідомлення" tabIndex={0} className="relative min-h-0 flex-1 space-y-3 overflow-y-auto p-4 md:p-6">
        <p className="mx-auto max-w-md text-center text-sm text-graphite">Не надсилай коди входу, документи, адресу, гроші чи відверті фото. Якщо просять або тиснуть — поскаржся й заблокуй. <Link href="/pidtrymka" className="link-underline font-semibold text-ink">Куди звернутися по допомогу</Link></p>
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.mine ? "items-end" : "items-start"}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-2.5 [overflow-wrap:anywhere] ${m.mine ? "rounded-br-md bg-lime" : "rounded-bl-md bg-paper"}`}>{m.text}</p>
            <p className="mt-0.5 flex min-h-5 items-center gap-2 text-xs text-graphite">
              {hydrated && clock(m.createdAt)}
              {!m.mine && <button type="button" onClick={() => setReport(report === String(m.id) ? null : String(m.id))} className="min-h-6 underline">Скарга</button>}
            </p>
            {report === String(m.id) && <ReportMenu kind="message" target={report} onClose={() => setReport(null)} />}
          </div>
        ))}
      </div>

      <div className="border-t border-line p-3 md:p-4">
        {error && <p role="alert" className="mb-3 font-semibold text-[#B42318]">{error}</p>}
        {state === "incoming" && (
          <>
            <p className="font-bold">@{person.username} хоче з тобою поговорити</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => answer(true)} className="app-btn app-btn-lime">Прийняти</button>
              <button type="button" disabled={busy} onClick={() => answer(false)} className="app-btn">Відхилити</button>
            </div>
            <p className="mt-2 text-sm text-graphite">Про відхилення людина не дізнається.</p>
          </>
        )}
        {state === "request" && <p className="font-semibold">Запит надіслано. Писати далі можна, коли людина його прийме.</p>}
        {state === "closed" && <p className="font-semibold">Цій людині зараз не можна написати.</p>}
        {canType && (
          <form onSubmit={send} className="flex items-end gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Повідомлення</span>
              <textarea name="message" value={text} onChange={(e) => setText(e.target.value)} maxLength={MESSAGE_MAX} rows={1} placeholder={state === "none" ? "Представся й скажи, чому пишеш" : "Напиши…"}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } }}
                className="field-sizing-content block max-h-40 min-h-12 w-full resize-none rounded-3xl bg-paper px-4 py-3 text-base leading-normal placeholder:text-graphite" />
            </label>
            <button type="submit" disabled={busy || !text.trim()} className="grid size-12 shrink-0 place-items-center rounded-full bg-lime hover:bg-lime-deep disabled:bg-paper disabled:text-graphite"><IconSend /><span className="sr-only">Надіслати</span></button>
          </form>
        )}
      </div>
    </section>
  );
}
