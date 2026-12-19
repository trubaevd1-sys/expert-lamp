import crypto from "node:crypto";
import { channelConfigured } from "@/server/delivery";
import { sendReminders } from "@/server/reminders";

const sha = (s: string) => crypto.createHash("sha256").update(s).digest();

/** Раз на день викликає планувальник хостингу: GET із заголовком Authorization: Bearer <CRON_SECRET>. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = req.headers.get("authorization") ?? "";
  if (secret.length < 16 || !crypto.timingSafeEqual(sha(given), sha(`Bearer ${secret}`))) return new Response("Not found", { status: 404 });
  if (!channelConfigured("email")) return Response.json({ error: "Пошту не налаштовано (SMTP_*)" }, { status: 503 });
  const r = await sendReminders(new Date());
  return Response.json(r, { status: r.failed > 0 ? 500 : 200 });
}
