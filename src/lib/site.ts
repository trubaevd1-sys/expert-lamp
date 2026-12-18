export const SITE = {
  /** Адреса сайту для SEO. Задай NEXT_PUBLIC_SITE_URL під час публікації. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  name: "WE МОЛОДЬ",
  description:
    "Навчання, перша робота, гранти, хакатони й підтримка для молоді 14–30 років. Перевірені можливості з дедлайнами та посиланнями на офіційні джерела.",
};

/** Статична версія для GitHub Pages: без сервера, тому без входу, кабінету й адмінки (scripts/build-pages.mjs). */
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
/** Підпапка сайту, наприклад /expert-lamp. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
