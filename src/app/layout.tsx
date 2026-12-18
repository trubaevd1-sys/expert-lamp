import type { Metadata, Viewport } from "next";
// Шрифти лежать локально (npm @fontsource, SIL OFL): збірка не залежить від Google Fonts.
import "@fontsource/montserrat/800-italic.css";
import "@fontsource/montserrat/900-italic.css";
import "@fontsource/golos-text/400.css";
import "@fontsource/golos-text/500.css";
import "@fontsource/golos-text/600.css";
import "@fontsource/golos-text/700.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "WE МОЛОДЬ — від першого кроку до власного результату",
    template: "%s · WE МОЛОДЬ",
  },
  description: SITE.description,
  applicationName: "WE МОЛОДЬ",
  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: "WE МОЛОДЬ",
    title: "WE МОЛОДЬ — від першого кроку до власного результату",
    description: SITE.description,
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#D6FA52",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uk">
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
