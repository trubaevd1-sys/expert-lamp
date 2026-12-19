"use server";

import { z } from "zod";
import { clientIpHash } from "@/server/auth";
import { run } from "@/server/db";
import { getOpportunity } from "@/lib/data";
import { REPORT_REASONS, type ReportReason } from "@/lib/reports";

const MAX_PER_HOUR = 5;
const schema = z.object({
  slug: z.string().max(100),
  reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], { error: "Обери, що не так" }),
  text: z.string().trim().max(500, "До 500 символів"),
});

export type ReportState = { ok: boolean; error?: string };

/** Звернення про помилку. Без акаунта й без контактів — лише текст. */
export async function reportAction(_prev: ReportState, fd: FormData): Promise<ReportState> {
  const parsed = schema.safeParse({ slug: fd.get("slug"), reason: fd.get("reason") ?? undefined, text: fd.get("text") ?? "" });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { slug, reason, text } = parsed.data;
  if (reason === "other" && !text) return { ok: false, error: "Напиши кількома словами, що не так" };
  if (!(await getOpportunity(slug))) return { ok: false, error: "Цієї можливості вже немає на сайті" };

  const now = Date.now();
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const ip = await clientIpHash();
  // ліміт перевіряємо в самому INSERT, щоб паралельні запити його не обійшли
  const res = await run(
    `INSERT INTO reports (slug, reason, text, ip_hash, created_at)
     SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM reports WHERE ip_hash = ? AND created_at > ?) < ?`,
    [slug, reason, text, ip, ago(0), ip, ago(3600_000), MAX_PER_HOUR],
  );
  if (res.rowsAffected === 0) return { ok: false, error: "Забагато звернень за годину. Спробуй пізніше." };
  // хеш IP потрібен тільки для ліміту, опрацьовані звернення — не довше року
  await run("UPDATE reports SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at < ?", [ago(86400_000)]);
  await run("DELETE FROM reports WHERE handled_at < ?", [ago(365 * 86400_000)]);
  return { ok: true };
}
