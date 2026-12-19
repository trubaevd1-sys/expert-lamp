const MONTHS_GEN = [
  "січня", "лютого", "березня", "квітня", "травня", "червня",
  "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
];
const MONTHS_SHORT = ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"];

/** «3 січня 2027» — без Intl, щоб сервер і браузер давали однаковий текст. */
export function formatDate(iso: string, withYear = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_GEN[m - 1]}${withYear ? ` ${y}` : ""}`;
}

export function formatDateShort(iso: string): { day: string; month: string; year: string } {
  const [y, m, d] = iso.split("-").map(Number);
  return { day: String(d), month: MONTHS_SHORT[m - 1], year: String(y) };
}

export function formatAge(o: { ageMin?: number; ageMax?: number; ageNote?: string }): string {
  if (o.ageMin !== undefined && o.ageMax !== undefined) return `${o.ageMin}–${o.ageMax} років`;
  if (o.ageMin !== undefined) return `${o.ageMin}+`;
  if (o.ageMax !== undefined) return `до ${o.ageMax} років`;
  return "Вік не вказано";
}

/** «1 день», «3 дні», «7 днів» */
export function pluralDays(n: number): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return `${n} днів`;
  if (b === 1) return `${n} день`;
  if (b >= 2 && b <= 4) return `${n} дні`;
  return `${n} днів`;
}

export function hostOf(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    // punycode → кирилиця для волонтерство.укр
    return h.startsWith("xn--") ? decodeURIComponentSafe(h) : h;
  } catch {
    return url;
  }
}

function decodeURIComponentSafe(h: string) {
  return h === "xn--b1aaixkebdqkid.xn--j1amh" ? "волонтерство.укр" : h;
}

export function pluralYears(n: number): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return `${n} років`;
  if (b === 1) return `${n} рік`;
  if (b >= 2 && b <= 4) return `${n} роки`;
  return `${n} років`;
}

const RULES = new Intl.PluralRules("uk");
/** Слово в потрібній формі: plural(2, "допис", "дописи", "дописів") → «дописи». */
export function plural(n: number, one: string, few: string, many: string) {
  const r = RULES.select(n);
  return r === "one" ? one : r === "few" ? few : many;
}
