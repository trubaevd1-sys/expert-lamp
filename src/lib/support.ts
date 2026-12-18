/** Контакти допомоги. Перевірено на сайтах організацій 18.12.2026. */
export const SUPPORT_CHECKED_AT = "2026-12-18";

export type Hotline = {
  name: string;
  who: string;
  phones: { label: string; tel: string; note?: string }[];
  schedule: string;
  sourceUrl: string;
  color: "flamingo" | "sky" | "lime" | "ember";
};

export const HOTLINES: Hotline[] = [
  {
    name: "Національна гаряча лінія для дітей та молоді",
    who: "«Ла Страда-Україна». Анонімно й конфіденційно, у будь-якій складній ситуації.",
    phones: [
      { label: "0 800 500 225", tel: "0800500225", note: "з мобільного або стаціонарного" },
      { label: "116 111", tel: "116111", note: "з мобільного" },
    ],
    schedule: "Безкоштовно. Графік роботи перевір на сайті організації.",
    sourceUrl: "https://la-strada.org.ua/garyachi-liniyi",
    color: "flamingo",
  },
  {
    name: "Lifeline Ukraine",
    who: "Лінія запобігання самогубствам і підтримки психічного здоров’я. Для всіх, незалежно від віку.",
    phones: [{ label: "7333", tel: "7333" }],
    schedule: "Цілодобово, 24/7. Конфіденційно.",
    sourceUrl: "https://lifelineukraine.com/",
    color: "sky",
  },
];

export const EMERGENCY = { label: "112", tel: "112" };
