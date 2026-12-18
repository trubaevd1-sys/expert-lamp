"use server";

import { z } from "zod";
import { createSession, issueCode, normalizeTarget, verifyCode, destroySession, type Channel } from "@/server/auth";
import { channelAvailable, deliverCode } from "@/server/delivery";

const channelSchema = z.enum(["email", "phone"]);

export type SendState = { ok: boolean; error?: string; target?: string; devCode?: string; retryIn?: number };

export async function sendCodeAction(channelRaw: string, raw: string): Promise<SendState> {
  const ch = channelSchema.safeParse(channelRaw);
  if (!ch.success) return { ok: false, error: "Обери пошту або телефон." };
  const channel: Channel = ch.data;
  const target = normalizeTarget(channel, String(raw ?? ""));
  if (!target) {
    return { ok: false, error: channel === "email" ? "Перевір адресу пошти." : "Введи український номер: +380 XX XXX XX XX." };
  }
  if (!(await channelAvailable(channel))) return { ok: false, error: "Цей спосіб входу ще не підключений. Спробуй інший." };
  const issued = await issueCode(channel, target);
  if (!issued.ok) return { ok: false, error: issued.error, retryIn: issued.retryIn };
  const sent = await deliverCode(channel, target, issued.code);
  if (!sent.ok) return { ok: false, error: sent.error };
  return { ok: true, target, devCode: sent.devCode };
}

export type VerifyState = { ok: boolean; error?: string; next?: string };

export async function verifyCodeAction(channelRaw: string, target: string, code: string): Promise<VerifyState> {
  const ch = channelSchema.safeParse(channelRaw);
  if (!ch.success || !/^\d{6}$/.test(String(code ?? "").trim())) return { ok: false, error: "Код — це 6 цифр." };
  const normalized = normalizeTarget(ch.data, String(target ?? ""));
  if (!normalized) return { ok: false, error: "Почни спочатку." };
  const res = await verifyCode(ch.data, normalized, code);
  if (!res.ok) return { ok: false, error: res.error };
  await createSession(res.userId);
  return { ok: true, next: "/kabinet" };
}

export async function logoutAction() {
  await destroySession();
}
