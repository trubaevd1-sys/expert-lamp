/** Тема кабінету: лише на цьому пристрої, у localStorage. Типово темна. */
export const THEME_KEY = "we-cab-theme";
export const THEMES = { dark: "Темна", light: "Світла", auto: "Як на пристрої" } as const;
export type Theme = keyof typeof THEMES;

export function applyTheme(t: Theme) {
  const light = t === "light" || (t === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
  if (light) document.documentElement.dataset.cab = "light";
  else delete document.documentElement.dataset.cab;
}

/** Виконується до першого малювання, щоб сторінка не блимала іншою темою. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="auto"&&matchMedia("(prefers-color-scheme: light)").matches)document.documentElement.dataset.cab="light"}catch(e){}`;
