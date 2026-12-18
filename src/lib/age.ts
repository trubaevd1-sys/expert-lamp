/** Вік і правила реєстрації. */
export const MIN_AGE = 14;
/** До цього віку потрібне підтвердження, що батьки або опікуни знають про акаунт. */
export const GUARDIAN_AGE = 16;

export function ageOn(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let a = ty - by;
  if (tm < bm || (tm === bm && td < bd)) a--;
  return a;
}

export const GENDERS = {
  female: "Жіноча",
  male: "Чоловіча",
  other: "Інше",
  none: "Не хочу вказувати",
} as const;
export type Gender = keyof typeof GENDERS;

export const REGIONS = [
  "Вінницька", "Волинська", "Дніпропетровська", "Донецька", "Житомирська", "Закарпатська", "Запорізька",
  "Івано-Франківська", "Київська", "Кіровоградська", "Луганська", "Львівська", "Миколаївська", "Одеська",
  "Полтавська", "Рівненська", "Сумська", "Тернопільська", "Харківська", "Херсонська", "Хмельницька",
  "Черкаська", "Чернівецька", "Чернігівська", "Автономна Республіка Крим", "м. Київ", "м. Севастополь",
  "За кордоном",
] as const;
