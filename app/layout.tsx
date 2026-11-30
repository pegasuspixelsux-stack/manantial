import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import { SITE } from "@/lib/site";
import { AttributionTracker } from "@/components/AttributionTracker";
import { SectionLinkRouter } from "@/components/luxora/SectionLinkRouter";
import "./globals.css";

// Site-wide typeface (body + headings), exposed as --font-sora for --font-sans.
const display = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Agua mineral para restaurantes, hoteles y comercios | Manantial", template: "%s | Manantial" },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, images: [{ url: SITE.ogImage }] },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-UY" className={`antialiased ${display.variable}`}>
      <body>
        {children}
        <AttributionTracker />
        <SectionLinkRouter />
      </body>
    </html>
  );
}
