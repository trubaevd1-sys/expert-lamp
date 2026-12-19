/**
 * Дані оператора для юридичних сторінок.
 * ⚠️ ПЕРЕД ПУБЛІКАЦІЄЮ заповни реальні значення (через змінні середовища або тут)
 * і покажи тексти юристу. Поки значення не задані, на сторінках видно позначку «заповнити».
 */
export const LEGAL = {
  operator: process.env.NEXT_PUBLIC_LEGAL_OPERATOR || "[назва організації або ФОП — заповнити перед запуском]",
  operatorCode: process.env.NEXT_PUBLIC_LEGAL_CODE || "[ЄДРПОУ / РНОКПП — заповнити]",
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS || "[юридична адреса — заповнити]",
  email: process.env.NEXT_PUBLIC_LEGAL_EMAIL || "[пошта для звернень — заповнити]",
  hosting: process.env.NEXT_PUBLIC_LEGAL_HOSTING || "[хостинг і база даних, країна розміщення серверів — заповнити]",
  updatedAt: "2026-12-19",
  filled: Boolean(process.env.NEXT_PUBLIC_LEGAL_OPERATOR && process.env.NEXT_PUBLIC_LEGAL_EMAIL),
};
