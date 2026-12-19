import type { MetadataRoute } from "next";
import { BASE_PATH, IS_STATIC } from "@/lib/site";

/** Щоб сайт можна було додати на екран телефона як застосунок. */
export default function manifest(): MetadataRoute.Manifest {
  const icon = (f: string, sizes: string, purpose: "any" | "maskable") => ({ src: `${BASE_PATH}/brand/${f}`, sizes, type: "image/png", purpose });
  return {
    name: "WE МОЛОДЬ",
    short_name: "WE МОЛОДЬ",
    description: "Навчання, робота, гранти й команда для молоді 14–30",
    lang: "uk",
    start_url: IS_STATIC ? `${BASE_PATH}/` : "/kabinet",
    scope: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#0b0b0c",
    theme_color: "#d6fa52",
    icons: [icon("app-192.png", "192x192", "any"), icon("app-512.png", "512x512", "any"), icon("app-maskable.png", "512x512", "maskable")],
  };
}
