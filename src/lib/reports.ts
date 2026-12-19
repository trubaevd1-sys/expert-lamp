/** Причини звернень про помилку на сторінці можливості. */
export const REPORT_REASONS = {
  link: "Посилання не відкривається",
  deadline: "Дедлайн або дати інші",
  terms: "Умови змінилися",
  scam: "Схоже на шахрайство",
  other: "Інше",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
