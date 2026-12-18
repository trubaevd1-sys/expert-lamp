/**
 * Слоти для фото. Поки src = null, показується фірмова графічна заглушка.
 * Щоб додати фото: поклади WebP/AVIF у public/images, впиши src і alt,
 * а автора, посилання й ліцензію — у brand/IMAGE-CREDITS.md.
 */
export type PhotoSlot = {
  src: string | null;
  alt: string;
  /** Що шукати на Unsplash / Pexels / Pixabay. */
  brief: string;
};

export const PHOTOS = {
  hero: {
    src: null,
    alt: "",
    brief: "Яскраве живе фото: компанія молоді 16–25 років сміється, працюючи разом за ноутбуком; денне світло, вертикальне або квадратне.",
  },
  learning: { src: null, alt: "", brief: "Підліток або студентка вчиться онлайн за ноутбуком, у навушниках, вдома чи в бібліотеці." },
  team: { src: null, alt: "", brief: "Команда молоді обговорює ідею біля дошки зі стікерами (хакатон, воркшоп)." },
  work: { src: null, alt: "", brief: "Молода людина на першій роботі або стажуванні: кав'ярня, офіс, майстерня." },
  volunteering: { src: null, alt: "", brief: "Молоді волонтери разом щось роблять: прибирання парку, сортування допомоги." },
  travel: { src: null, alt: "", brief: "Молодь у подорожі/на обміні: вокзал, рюкзаки, місто." },
  events: { src: null, alt: "", brief: "Подія: молодь на конференції чи фестивалі, сцена, світло." },
} satisfies Record<string, PhotoSlot>;

export type PhotoKey = keyof typeof PHOTOS;
