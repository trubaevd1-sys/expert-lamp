import { z } from "zod";
import { REGIONS } from "./age.ts"; // з розширенням, бо файл читає і Node (npm run db:seed)

/** Дата у форматі РРРР-ММ-ДД. */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Дата має бути у форматі РРРР-ММ-ДД")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Неіснуюча дата");

export const DIRECTION_SLUGS = [
  "spilnota",
  "osvita",
  "robota",
  "granty",
  "podii",
  "startapy",
  "fond",
  "pidtrymka",
  "mizhnarodne",
  "volonterstvo",
  "portfolio",
  "ai",
] as const;

export const directionSlug = z.enum(DIRECTION_SLUGS);
export type DirectionSlug = z.infer<typeof directionSlug>;

export const FORMATS = { online: "Онлайн", offline: "Офлайн", hybrid: "Онлайн + офлайн" } as const;
export const KINDS = {
  event: "Подія",
  contest: "Конкурс",
  hackathon: "Хакатон",
  grant: "Грант",
  scholarship: "Стипендія",
  course: "Курс",
  platform: "Платформа",
  job: "Робота",
  program: "Програма",
  volunteering: "Волонтерство",
} as const;

export const opportunitySchema = z
  .object({
    /** Унікальний id, він же частина адреси: /mozhlyvosti/<slug> */
    slug: z.string().regex(/^[a-z0-9-]+$/, "Тільки латиниця в нижньому регістрі, цифри й дефіси"),
    /** Чи показувати на сайті. false — чернетка (наприклад, умови не підтвердились). */
    published: z.boolean(),
    title: z.string().min(3),
    /** Одне речення для картки. */
    summary: z.string().min(10).max(220),
    /** Абзаци «Що це». */
    about: z.array(z.string().min(1)).min(1),
    /** Хто організовує (як написано в джерелі). */
    organizer: z.string().optional(),
    directions: z.array(directionSlug).min(1),
    kind: z.enum(Object.keys(KINDS) as [keyof typeof KINDS, ...(keyof typeof KINDS)[]]),
    format: z.enum(Object.keys(FORMATS) as [keyof typeof FORMATS, ...(keyof typeof FORMATS)[]]),
    location: z.string().optional(),
    /** Області, куди треба приїхати. Порожньо — підходить для всієї України. */
    regions: z.array(z.enum(REGIONS)).optional(),
    /** Вік. Якщо невідомо — не вказуй, і заповни ageNote. */
    ageMin: z.number().int().min(0).max(99).optional(),
    ageMax: z.number().int().min(0).max(99).optional(),
    ageNote: z.string().optional(),
    /** Для кого — простими словами. */
    audience: z.array(z.string().min(1)).min(1),
    /** Умови, вимоги, що треба зробити. */
    conditions: z.array(z.string().min(1)).min(1),
    cost: z.string().optional(),
    /** Коли відкривається набір. До цього дня статус — «Скоро відкриється». */
    opensAt: isoDate.optional(),
    /** Останній день подачі. Якщо дедлайну нема (постійна можливість) — не вказуй. */
    deadline: isoDate.optional(),
    deadlineNote: z.string().optional(),
    /** Дата/період події, якщо є. Коли дедлайну нема, можливість завершується після endDate. */
    eventDate: isoDate.optional(),
    endDate: isoDate.optional(),
    eventDateText: z.string().optional(),
    /** Ручний статус, якщо дата не описує ситуацію. */
    manualStatus: z.enum(["closed", "waiting"]).optional(),
    manualStatusNote: z.string().optional(),
    /** Офіційне джерело. */
    sourceUrl: z.url({ protocol: /^https?$/, error: "Потрібне посилання https://…" }),
    sourceName: z.string().min(2),
    /** Коли ми востаннє звірили умови з джерелом. */
    checkedAt: isoDate,
    /** Спеціальні попередження. */
    flags: z.array(z.enum(["job-safety", "minors-work", "obligation"])).default([]),
    obligationNote: z.string().optional(),
  })
  .superRefine((o, ctx) => {
    if (o.ageMin !== undefined && o.ageMax !== undefined && o.ageMin > o.ageMax) {
      ctx.addIssue({ code: "custom", message: "ageMin більший за ageMax", path: ["ageMin"] });
    }
    if (o.ageMin === undefined && o.ageMax === undefined && !o.ageNote) {
      ctx.addIssue({ code: "custom", message: "Вкажи вік або ageNote (наприклад, «Вік не вказано»)", path: ["ageNote"] });
    }
    if (o.opensAt && o.deadline && o.opensAt > o.deadline) {
      ctx.addIssue({ code: "custom", message: "Набір відкривається пізніше за дедлайн", path: ["opensAt"] });
    }
    if (o.flags.includes("obligation") && !o.obligationNote) {
      ctx.addIssue({ code: "custom", message: "Для flags: obligation потрібен obligationNote", path: ["obligationNote"] });
    }
  });

export type Opportunity = z.infer<typeof opportunitySchema>;

export const directionSchema = z.object({
  slug: directionSlug,
  number: z.number().int().min(1).max(12),
  title: z.string(),
  short: z.string(),
  /** live — працює; catalog — працює як каталог; partial — частково; soon — скоро. */
  status: z.enum(["live", "catalog", "partial", "soon"]),
  statusText: z.string(),
  color: z.enum(["lime", "ember", "sky", "flamingo"]),
  lead: z.string(),
  works: z.array(z.string()),
  planned: z.array(z.string()),
  materials: z
    .array(z.object({ title: z.string(), url: z.url(), note: z.string().optional() }))
    .default([]),
});

export type Direction = z.infer<typeof directionSchema>;
