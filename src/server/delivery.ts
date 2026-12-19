/**
 * Доставка одноразових кодів.
 * Пошта — SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM).
 * SMS — TurboSMS (TURBOSMS_TOKEN, TURBOSMS_SENDER).
 * Без налаштувань код показується на екрані ТІЛЬКИ локально: режим розробки або AUTH_DEV_CODES=1,
 * і лише коли сайт відкрито через localhost. На живому домені показ коду неможливий.
 * Ключі живуть тільки в .env.local або в налаштуваннях хостингу — ніколи в git.
 */
import "server-only";
import { headers } from "next/headers";
import type { Channel } from "./auth";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** Інакше будь-хто увійшов би в чужий акаунт, просто побачивши код. */
export async function devCodesAllowed() {
  if (process.env.AUTH_DEV_CODES !== "1" && process.env.NODE_ENV === "production") return false;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site && !LOCAL.test(new URL(site).host)) return false;
  const h = await headers();
  const fwd = h.get("x-forwarded-host");
  return LOCAL.test(h.get("host") ?? "") && (!fwd || LOCAL.test(fwd));
}

export function channelConfigured(channel: Channel) {
  if (channel === "email") return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
  return Boolean(process.env.TURBOSMS_TOKEN && process.env.TURBOSMS_SENDER);
}

export async function channelAvailable(channel: Channel) {
  return channelConfigured(channel) || (await devCodesAllowed());
}

export async function sendMail(m: { to: string; subject: string; text: string; html: string; headers?: Record<string, string> }) {
  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: process.env.SMTP_FROM, ...m });
}

type Result = { ok: true; devCode?: string } | { ok: false; error: string };

export async function deliverCode(channel: Channel, target: string, code: string): Promise<Result> {
  const text = `Твій код для входу у WE МОЛОДЬ: ${code}. Діє 10 хвилин. Нікому його не повідомляй.`;

  if (!channelConfigured(channel)) {
    if (!(await devCodesAllowed())) return { ok: false, error: "Вхід цим способом тимчасово недоступний. Спробуй інший." };
    console.info(`[dev] код для ${target}: ${code}`);
    return { ok: true, devCode: code };
  }

  try {
    if (channel === "email") {
      await sendMail({
        to: target,
        subject: `Код для входу: ${code}`,
        text: `${text}\n\nЯкщо ти не намагався(-лась) увійти — просто ігноруй цей лист.`,
        html: `<div style="font-family:Arial,sans-serif;font-size:16px;color:#0A0A0A">
          <p>Твій код для входу у <b>WE МОЛОДЬ</b>:</p>
          <p style="display:inline-block;background:#D6FA52;padding:12px 20px;font-size:32px;font-weight:900;letter-spacing:6px">${code}</p>
          <p>Код діє 10 хвилин. Нікому його не повідомляй — навіть «адміністрації».</p>
          <p style="color:#5E5E58;font-size:13px">Якщо ти не намагався(-лась) увійти — просто ігноруй цей лист.</p></div>`,
      });
    } else {
      const res = await fetch("https://api.turbosms.ua/message/send.json", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.TURBOSMS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          recipients: [target.replace(/^\+/, "")],
          sms: { sender: process.env.TURBOSMS_SENDER, text },
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`TurboSMS HTTP ${res.status}`);
    }
    return { ok: true };
  } catch (e) {
    console.error("Помилка доставки коду:", (e as Error).message);
    return { ok: false, error: "Не вдалося надіслати код. Спробуй ще раз за хвилину." };
  }
}
