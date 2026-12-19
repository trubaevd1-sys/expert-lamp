"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { getSessionUser, destroySession, deleteUserSessions, createSession } from "@/server/auth";
import { run, audit, purgeUser } from "@/server/db";
import {
  APP_STATUSES, deleteApplication, getApplication, getSaved, setSaved, upsertApplication, type ChecklistItem,
} from "@/server/account";
import { getOpportunities } from "@/lib/data";
import { DIRECTION_SLUGS } from "@/lib/schema";
import { GENDERS, GUARDIAN_AGE, MIN_AGE, REGIONS, ageOn } from "@/lib/age";
import { COVERS, NAME_RE, contactsError, pickSkills } from "@/lib/community";
import { todayKyiv } from "@/lib/status";

async function me() {
  const u = await getSessionUser();
  if (!u) throw new Error("Потрібно увійти");
  return u;
}

async function knownSlug(slug: string) {
  return (await getOpportunities()).some((o) => o.slug === slug);
}

/* ---------- Збережене ---------- */

export async function setSavedAction(slug: string, on: boolean) {
  const u = await getSessionUser();
  if (!u) return { ok: false };
  if (!(await knownSlug(slug))) return { ok: false };
  await setSaved(u.id, slug, on);
  return { ok: true };
}

export async function clearSavedAction() {
  const u = await getSessionUser();
  if (!u) return { ok: false };
  await run("DELETE FROM saved WHERE user_id = ?", [u.id]);
  return { ok: true };
}

/** Додає збережене до входу в акаунт (передається лише раз) і повертає список з акаунта. */
export async function syncSavedAction(local: string[]): Promise<string[] | null> {
  const u = await getSessionUser();
  if (!u) return null;
  const valid = new Set((await getOpportunities()).map((o) => o.slug));
  for (const slug of local.slice(0, 200)) {
    if (typeof slug === "string" && valid.has(slug)) await setSaved(u.id, slug, true);
  }
  return (await getSaved(u.id)).filter((s) => valid.has(s));
}

/* ---------- Трекер заявок ---------- */

const statusSchema = z.enum(Object.keys(APP_STATUSES) as [keyof typeof APP_STATUSES, ...(keyof typeof APP_STATUSES)[]]);
const checklistSchema = z.array(z.object({ text: z.string().trim().min(1).max(160), done: z.boolean() })).max(20);

export async function trackAction(slug: string) {
  const u = await me();
  if (!(await knownSlug(slug))) return { ok: false };
  await upsertApplication(u.id, slug, {});
  return { ok: true };
}

export async function updateApplicationAction(
  slug: string,
  patch: { status?: string; note?: string; checklist?: ChecklistItem[] },
) {
  const u = await me();
  const status = patch.status === undefined ? undefined : statusSchema.parse(patch.status);
  const note = patch.note === undefined ? undefined : z.string().max(1000).parse(patch.note);
  const checklist = patch.checklist === undefined ? undefined : checklistSchema.parse(patch.checklist);
  if (!(await getApplication(u.id, slug))) return { ok: false };
  await upsertApplication(u.id, slug, { status, note, checklist });
  return { ok: true };
}

export async function untrackAction(slug: string) {
  const u = await me();
  await deleteApplication(u.id, slug);
  return { ok: true };
}

/* ---------- Профіль ---------- */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Вкажи дату народження");
const nameSchema = z.string().trim().min(1, "Вкажи ім'я").max(40, "Задовге ім'я").regex(NAME_RE, "Лише букви, апостроф або дефіс");

export type FormState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

function checkBirth(birth: string): string | null {
  const t = Date.parse(birth);
  if (Number.isNaN(t)) return "Неіснуюча дата";
  const today = todayKyiv(new Date());
  if (birth > today) return "Дата з майбутнього?";
  const age = ageOn(birth, today);
  if (age > 100) return "Перевір рік народження";
  if (age < MIN_AGE) return `Реєстрація доступна з ${MIN_AGE} років`;
  return null;
}

export async function onboardAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  const firstName = nameSchema.safeParse(fd.get("firstName"));
  const lastName = z.string().trim().max(40).safeParse(fd.get("lastName") ?? "");
  const birth = isoDate.safeParse(fd.get("birthDate"));
  const fieldErrors: Record<string, string> = {};
  if (!firstName.success) fieldErrors.firstName = firstName.error.issues[0].message;
  if (!lastName.success) fieldErrors.lastName = "Задове прізвище";
  if (!birth.success) fieldErrors.birthDate = "Вкажи дату народження";
  else {
    const err = checkBirth(birth.data);
    if (err && err.startsWith("Реєстрація")) {
      // молодше 14: не зберігаємо жодних даних, видаляємо щойно створений акаунт
      if (!u.onboarded) await purgeUser(u.id);
      await destroySession();
      redirect("/uviyty/zarano");
    }
    if (err) fieldErrors.birthDate = err;
  }
  if (fd.get("terms") !== "on") fieldErrors.terms = "Потрібна твоя згода";
  if (birth.success && !fieldErrors.birthDate) {
    const age = ageOn(birth.data, todayKyiv(new Date()));
    if (age < GUARDIAN_AGE && fd.get("guardian") !== "on") fieldErrors.guardian = "Потрібне підтвердження";
  }
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  const age = ageOn(birth.data!, todayKyiv(new Date()));
  const now = new Date().toISOString();
  await run(
    "UPDATE users SET first_name = ?, last_name = ?, birth_date = ?, onboarded = 1, terms_accepted_at = ?, guardian_consent = ? WHERE id = ?",
    [firstName.data!, lastName.data ?? "", birth.data!, now, age < GUARDIAN_AGE ? 1 : 0, u.id],
  );
  await audit(u.id, "user.onboard", u.id);
  redirect("/kabinet");
}

export async function profileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  const schema = z.object({
    firstName: nameSchema,
    lastName: z.string().trim().max(40, "Задове прізвище"),
    bio: z.string().trim().max(300, "До 300 символів"),
    gender: z.enum(Object.keys(GENDERS) as [string, ...string[]]).or(z.literal("")),
    region: z.enum(REGIONS as unknown as [string, ...string[]]).or(z.literal("")),
    birthDate: isoDate,
  });
  const parsed = schema.safeParse({
    firstName: fd.get("firstName"),
    lastName: fd.get("lastName") ?? "",
    bio: fd.get("bio") ?? "",
    gender: fd.get("gender") ?? "",
    region: fd.get("region") ?? "",
    birthDate: fd.get("birthDate"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors };
  }
  const birthErr = checkBirth(parsed.data.birthDate);
  if (birthErr) return { ok: false, fieldErrors: { birthDate: birthErr } };
  const today = todayKyiv(new Date());
  if (ageOn(parsed.data.birthDate, today) < GUARDIAN_AGE && u.birthDate && ageOn(u.birthDate, today) >= GUARDIAN_AGE) {
    return { ok: false, fieldErrors: { birthDate: `До ${GUARDIAN_AGE} років потрібна згода батьків — створи акаунт заново з правильною датою` } };
  }
  // вік визначає, хто з ким може листуватися, тому у спільноті його не змінити
  if (u.username && parsed.data.birthDate !== u.birthDate) {
    return { ok: false, fieldErrors: { birthDate: "У спільноті дату народження змінити не можна. Якщо там помилка, напиши нам" } };
  }
  const bioErr = contactsError(parsed.data.bio);
  if (bioErr) return { ok: false, fieldErrors: { bio: bioErr } };
  const interests = fd.getAll("interests").map(String).filter((s) => (DIRECTION_SLUGS as readonly string[]).includes(s));
  const d = parsed.data;
  await run(
    "UPDATE users SET first_name = ?, last_name = ?, bio = ?, gender = ?, region = ?, birth_date = ?, interests = ?, skills = ? WHERE id = ?",
    [d.firstName, d.lastName, d.bio, d.gender || null, d.region || null, d.birthDate, JSON.stringify(interests), JSON.stringify(pickSkills(fd.getAll("skills"))), u.id],
  );
  return { ok: true, message: "Збережено" };
}

export async function setCoverAction(cover: string) {
  const u = await me();
  if (!Object.hasOwn(COVERS, cover)) return { ok: false };
  await run("UPDATE users SET cover = ? WHERE id = ?", [cover, u.id]);
  return { ok: true };
}

export async function setRemindersAction(on: boolean) {
  const u = await me();
  if (on && !u.email) return { ok: false };
  await run("UPDATE users SET reminders = ? WHERE id = ?", [on ? 1 : 0, u.id]);
  return { ok: true };
}

const MAX_UPLOAD = 6 * 1024 * 1024;

export async function avatarAction(fd: FormData): Promise<FormState> {
  const u = await me();
  const file = fd.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Обери фото" };
  if (file.size > MAX_UPLOAD) return { ok: false, error: "Фото до 6 МБ" };
  const buf = Buffer.from(await file.arrayBuffer());
  try {
    const sharp = (await import("sharp")).default;
    // квадрат 256×256, WebP; sharp не копіює EXIF — геолокація та модель телефону зникають
    const out = await sharp(buf, { limitInputPixels: 40_000_000 }).rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
    await run("UPDATE users SET avatar = ?, avatar_version = avatar_version + 1 WHERE id = ?", [out, u.id]);
  } catch {
    return { ok: false, error: "Не вдалося прочитати фото. Спробуй JPG, PNG або WebP." };
  }
  return { ok: true, message: "Фото оновлено" };
}

export async function removeAvatarAction(): Promise<FormState> {
  const u = await me();
  await run("UPDATE users SET avatar = NULL, avatar_version = avatar_version + 1 WHERE id = ?", [u.id]);
  return { ok: true, message: "Фото видалено" };
}

/* ---------- Безпека й акаунт ---------- */

export async function logoutEverywhereAction() {
  const u = await me();
  await deleteUserSessions(u.id);
  await createSession(u.id);
  return { ok: true };
}

export async function deleteAccountAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "ВИДАЛИТИ") {
    return { ok: false, error: "Напиши слово ВИДАЛИТИ, щоб підтвердити" };
  }
  await purgeUser(u.id);
  await audit(null, "user.delete", u.id);
  await destroySession();
  return { ok: true, message: "Акаунт видалено" };
}
