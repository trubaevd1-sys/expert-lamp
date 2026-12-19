/** Правила й тексти спільноти, спільні для сервера й браузера. */
export const POST_MAX = 500;
export const MESSAGE_MAX = 1000;
export const ADULT_AGE = 18;

export const DM_POLICIES = {
  all: "Усі моєї вікової групи",
  following: "Лише ті, на кого я підписаний(-а)",
  none: "Ніхто",
} as const;
export type DmPolicy = keyof typeof DM_POLICIES;

export const CONTENT_REASONS = {
  harass: "Цькування або погрози",
  adult: "Сексуальний зміст або домагання",
  scam: "Шахрайство чи спам",
  danger: "Небезпека для життя",
  personal: "Чужі особисті дані",
  other: "Інше порушення правил",
} as const;
export type ContentReason = keyof typeof CONTENT_REASONS;

export const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;
const RESERVED = /admin|moder|support|pidtrymk|official|wemolod|we_molod|^(system|root|team|null|undefined)$/;

/** Повертає текст помилки або null. */
export function usernameError(name: string): string | null {
  if (name.length < 3 || name.length > 20) return "Від 3 до 20 символів";
  if (!USERNAME_RE.test(name)) return "Латинські букви, цифри й «_»; перша — буква";
  if (RESERVED.test(name)) return "Цей юзернейм зарезервовано";
  return null;
}

/** У відкритих текстах не пропускаємо контакти: їх бачать усі, зокрема незнайомці. */
export function contactsError(text: string): string | null {
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return "Не публікуй пошту: її побачать усі";
  if (/(?:t\.me|wa\.me|telegram\.me|viber\.com)\//i.test(text)) return "Не публікуй посилання на месенджери: їх побачать усі";
  const runs = text.match(/\+?\d(?:[\s().-]*\d){8,}/g) ?? [];
  for (const r of runs) {
    const d = r.replace(/\D/g, "");
    if (/^(38)?0\d{9}$/.test(d)) return "Не публікуй номер телефону: його побачать усі";
    if (d.length >= 13 && d.length <= 19) return "Схоже на номер картки. Не публікуй його";
  }
  return null;
}

export type Person = { username: string; name: string; initials: string; avatar: string | null };
export type Post = {
  id: number; text: string; createdAt: string; parentId: number | null; deleted: boolean; hidden: boolean;
  author: Person | null; mine: boolean; team: boolean; likes: number; replies: number; liked: boolean; opp: { slug: string; title: string } | null;
};
export type Message = { id: number; mine: boolean; text: string; createdAt: string };
/** request — чекає згоди; incoming — чекає моєї згоди. */
export type ChatState = "none" | "request" | "incoming" | "open" | "closed";
export type ActionResult = { ok: boolean; error?: string };

/** «щойно», «5 хв», «3 год», «2 дн», далі — дата. */
export function timeAgo(iso: string, now: string): string {
  const min = Math.floor((Date.parse(now) - Date.parse(iso)) / 60_000);
  if (min < 1) return "щойно";
  if (min < 60) return `${min} хв`;
  if (min < 1440) return `${Math.floor(min / 60)} год`;
  if (min < 7 * 1440) return `${Math.floor(min / 1440)} дн`;
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
}

/** Колір обкладинки профілю. */
export const COVERS = {
  lime: { label: "Лайм", cls: "bg-lime" },
  sky: { label: "Небо", cls: "bg-sky" },
  flamingo: { label: "Фламінго", cls: "bg-flamingo" },
  ember: { label: "Жар", cls: "bg-ember" },
} as const;
export type Cover = keyof typeof COVERS;
export const coverOf = (v: string) => COVERS[v in COVERS ? (v as Cover) : "lime"];
