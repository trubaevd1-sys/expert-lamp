/**
 * Листи про дедлайни: за тиждень і за день. Тільки тим, хто сам увімкнув їх у профілі.
 * Запускає /api/cron/reminders раз на день. Якщо один запуск пропущено, наступний наздожене:
 * вікно — «2–7 днів» і «0–1 день», а reminder_log не дає надіслати двічі.
 */
import "server-only";
import crypto from "node:crypto";
import { hmac } from "./auth";
import { q, run } from "./db";
import { sendMail } from "./delivery";
import { getOpportunities } from "@/lib/data";
import { formatDate, pluralDays } from "@/lib/format";
import type { Opportunity } from "@/lib/schema";
import { SITE } from "@/lib/site";
import { daysBetween, getStatus, todayKyiv } from "@/lib/status";

export function unsubscribeToken(userId: string) {
  return hmac("unsubscribe:" + userId).slice(0, 40);
}

export async function unsubscribe(userId: string, token: string): Promise<boolean> {
  const a = Buffer.from(unsubscribeToken(userId));
  const b = Buffer.from(token);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  await run("UPDATE users SET reminders = 0 WHERE id = ?", [userId]);
  return true;
}

const html = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

type Due = { o: Opportunity; kind: "week" | "day"; days: number };

export async function sendReminders(now: Date) {
  const today = todayKyiv(now);
  const due = new Map<string, Due>();
  for (const o of await getOpportunities()) {
    if (!o.deadline || ["closed", "waiting", "soon"].includes(getStatus(o, today))) continue;
    const days = daysBetween(today, o.deadline);
    if (days >= 0 && days <= 7) due.set(o.slug, { o, days, kind: days <= 1 ? "day" : "week" });
  }
  const result = { sent: 0, failed: 0 };
  if (due.size === 0) return result;

  // подані заявки вже не потребують нагадувань
  const rows = await q<{ id: string; email: string; first_name: string; slug: string }>(
    `SELECT u.id, u.email, u.first_name, x.slug FROM users u
       JOIN (SELECT user_id, slug FROM saved UNION SELECT user_id, slug FROM applications) x ON x.user_id = u.id
       LEFT JOIN applications a ON a.user_id = u.id AND a.slug = x.slug
      WHERE u.reminders = 1 AND u.status = 'active' AND u.onboarded = 1 AND u.email IS NOT NULL
        AND (a.status IS NULL OR a.status IN ('planned', 'preparing'))
      ORDER BY u.id`,
  );
  const people = new Map<string, { email: string; name: string; items: Due[] }>();
  for (const r of rows) {
    const d = due.get(r.slug);
    if (!d) continue;
    // спершу записуємо, потім надсилаємо: два одночасні запуски не дадуть двох листів
    const claimed = await run("INSERT OR IGNORE INTO reminder_log (user_id, slug, kind, deadline, sent_at) VALUES (?, ?, ?, ?, ?)", [r.id, r.slug, d.kind, d.o.deadline!, now.toISOString()]);
    if (claimed.rowsAffected === 0) continue;
    if (!people.has(r.id)) people.set(r.id, { email: r.email, name: r.first_name, items: [] });
    people.get(r.id)!.items.push(d);
  }

  for (const [id, p] of people) {
    const items = p.items.sort((a, b) => a.days - b.days);
    const left = (d: number) => (d === 0 ? "сьогодні" : d === 1 ? "завтра" : `ще ${pluralDays(d)}`);
    const url = (slug: string) => `${SITE.url}/mozhlyvosti/${slug}`;
    const off = `${SITE.url}/api/vidpyska?u=${id}&t=${unsubscribeToken(id)}`;
    try {
      await sendMail({
        to: p.email,
        subject: items.length === 1 ? `Дедлайн ${left(items[0].days)}: ${items[0].o.title}` : `Скоро дедлайни: ${items.length}`,
        headers: { "List-Unsubscribe": `<${off}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        text: `Привіт, ${p.name}!\n\n${items.map(({ o, days }) => `• ${o.title} — ${left(days)} (${formatDate(o.deadline!)})\n  ${url(o.slug)}`).join("\n\n")}\n\nПеред подачею звір умови на офіційному сайті.\n\nВимкнути нагадування: ${off}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0A0A0A">
          <p>Привіт, ${html(p.name)}!</p>
          <ul style="padding-left:20px">${items.map(({ o, days }) => `<li style="margin-bottom:12px"><a href="${html(url(o.slug))}" style="color:#0A0A0A;font-weight:700">${html(o.title)}</a><br><span style="background:#D6FA52;padding:1px 6px;font-weight:700">${left(days)}</span> · ${formatDate(o.deadline!)}</li>`).join("")}</ul>
          <p>Перед подачею звір умови на офіційному сайті.</p>
          <p style="color:#5E5E58;font-size:13px">Ти отримав(-ла) цей лист, бо увімкнув(-ла) нагадування у WE МОЛОДЬ. <a href="${html(off)}" style="color:#5E5E58">Вимкнути</a></p></div>`,
      });
      result.sent++;
    } catch (e) {
      result.failed++;
      console.error("Нагадування не надіслано:", (e as Error).message);
      // наступний запуск спробує ще раз
      for (const { o, kind } of items) await run("DELETE FROM reminder_log WHERE user_id = ? AND slug = ? AND kind = ? AND deadline = ?", [id, o.slug, kind, o.deadline!]);
    }
  }
  return result;
}
