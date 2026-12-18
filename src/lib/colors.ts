export type BrandColor = "lime" | "ember" | "sky" | "flamingo";

export const BG: Record<BrandColor, string> = {
  lime: "bg-lime",
  ember: "bg-ember",
  sky: "bg-sky",
  flamingo: "bg-flamingo",
};

export const CSS_VAR: Record<BrandColor, string> = {
  lime: "var(--color-lime)",
  ember: "var(--color-ember)",
  sky: "var(--color-sky)",
  flamingo: "var(--color-flamingo)",
};
