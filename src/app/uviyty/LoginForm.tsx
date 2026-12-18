"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { sendCodeAction, verifyCodeAction } from "./actions";
import { refreshMe } from "@/lib/client-hooks";
import { IconArrow, IconLock, IconMail, IconPhone } from "@/components/icons";

type Channel = "email" | "phone";

export function LoginForm({ available }: { available: Record<Channel, boolean> }) {
  const router = useRouter();
  const [channel, setChannel] = useState<Channel>(available.email ? "email" : "phone");
  const [value, setValue] = useState("");
  const [step, setStep] = useState<"target" | "code">("target");
  const [target, setTarget] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [pending, start] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  function send(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    start(async () => {
      const r = await sendCodeAction(channel, step === "code" ? target : value);
      if (!r.ok) {
        setError(r.error ?? "Щось пішло не так");
        if (r.retryIn) setWait(r.retryIn);
        return;
      }
      setTarget(r.target!);
      setDevCode(r.devCode ?? null);
      setCode("");
      setStep("code");
      setWait(60);
    });
  }

  function verify(digits: string) {
    setError(null);
    start(async () => {
      const r = await verifyCodeAction(channel, target, digits);
      if (!r.ok) {
        setError(r.error ?? "Щось пішло не так");
        setCode("");
        codeRef.current?.focus();
        return;
      }
      refreshMe();
      router.replace(r.next ?? "/kabinet");
      router.refresh();
    });
  }

  const tabCls = (on: boolean) =>
    `flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 border-ink font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white hover:bg-lime"}`;

  if (step === "code") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          verify(code);
        }}
        className="space-y-5"
        aria-busy={pending}
      >
        <div>
          <p className="text-lg">
            Ми надіслали код на <b className="break-all">{target}</b>.
          </p>
          <button type="button" className="link-underline mt-1 text-sm font-semibold" onClick={() => { setStep("target"); setError(null); setDevCode(null); }}>
            Змінити {channel === "email" ? "пошту" : "номер"}
          </button>
        </div>
        {devCode && (
          <p className="rounded-xl border-2 border-dashed border-ink bg-paper p-3 text-sm" role="status">
            <b>Режим розробки:</b> пошта/SMS ще не підключені, тому код показуємо тут — <b className="font-mono text-base tracking-widest">{devCode}</b>
          </p>
        )}
        <label className="block">
          <span className="font-bold">Код з 6 цифр</span>
          <input
            ref={codeRef}
            value={code}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(d);
              if (d.length === 6) verify(d);
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            aria-invalid={!!error}
            aria-describedby={error ? "login-error" : undefined}
            className="mt-2 block min-h-16 w-full rounded-xl border-2 border-ink bg-white px-4 text-center font-display text-4xl font-black italic tracking-[0.4em] placeholder:text-line"
            placeholder="••••••"
          />
        </label>
        {error && <p id="login-error" role="alert" className="font-semibold text-[#B42318]">{error}</p>}
        <button type="submit" className="btn-primary w-full justify-center" disabled={pending || code.length !== 6}>
          {pending ? "Перевіряємо…" : "Увійти"} <IconArrow />
        </button>
        <p className="text-center text-sm text-graphite">
          {wait > 0 ? (
            <>Надіслати ще раз можна через {wait} с</>
          ) : (
            <button type="button" onClick={() => send()} className="link-underline font-semibold text-ink" disabled={pending}>
              Надіслати код ще раз
            </button>
          )}
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={send} className="space-y-5" aria-busy={pending}>
      <div role="radiogroup" aria-label="Як отримати код" className="flex gap-2">
        {(["email", "phone"] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={channel === c}
            disabled={!available[c]}
            onClick={() => { setChannel(c); setValue(""); setError(null); }}
            className={`${tabCls(channel === c)} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {c === "email" ? <IconMail className="size-4" /> : <IconPhone className="size-4" />}
            {c === "email" ? "Пошта" : "Телефон"}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="font-bold">{channel === "email" ? "Твоя пошта" : "Номер телефону"}</span>
        <input
          key={channel}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          type={channel === "email" ? "email" : "tel"}
          inputMode={channel === "email" ? "email" : "tel"}
          autoComplete={channel === "email" ? "email" : "tel"}
          placeholder={channel === "email" ? "name@example.com" : "+380 67 123 45 67"}
          required
          autoFocus
          aria-invalid={!!error}
          aria-describedby={error ? "login-error" : "login-hint"}
          className="mt-2 block min-h-14 w-full rounded-xl border-2 border-ink bg-white px-4 text-lg placeholder:text-graphite"
        />
        <span id="login-hint" className="mt-2 block text-sm text-graphite">
          {channel === "email" ? "Надішлемо лист з кодом. Пароль не потрібен." : "Надішлемо SMS з кодом. Тільки українські номери."}
        </span>
      </label>
      {error && <p id="login-error" role="alert" className="font-semibold text-[#B42318]">{error}</p>}
      <button type="submit" className="btn-primary w-full justify-center" disabled={pending || wait > 0}>
        {pending ? "Надсилаємо…" : wait > 0 ? `Зачекай ${wait} с` : "Отримати код"} <IconArrow />
      </button>
      <p className="flex gap-2 text-sm text-graphite">
        <IconLock className="mt-0.5 size-4 shrink-0" />
        <span>
          Реєстрація — з 14 років. Продовжуючи, ти приймаєш{" "}
          <Link href="/umovy" className="link-underline font-semibold text-ink">Умови</Link> і{" "}
          <Link href="/pryvatnist" className="link-underline font-semibold text-ink">Політику конфіденційності</Link>.
        </span>
      </p>
    </form>
  );
}
