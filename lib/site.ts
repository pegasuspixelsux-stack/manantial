import type { Metadata } from "next";

/** Public site settings used for metadata, canonical URLs, sitemap and JSON-LD. */
export const SITE = {
  name: "Manantial",
  /** Set NEXT_PUBLIC_SITE_URL to your production domain (no trailing slash); on Vercel it falls back to the project's production URL. */
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
  ).replace(/\/+$/, ""),
  locale: "es_UY",
  description:
    "Venta mayorista de agua mineral natural para restaurantes, hoteles y comercios: botellas de 600 ml y 1 L, bidón de 6 L y bidón de 20 L para dispenser.",
  ogImage: "/og.jpg",
  areaServed: ["Montevideo", "Canelones", "Maldonado", "Rocha"],
  /**
   * Google Business Profile rating shown in the hero. PLACEHOLDER VALUES — replace with the real
   * rating, review count and the profile's reviews link before going live (or set to null to hide).
   */
  /**
   * Data controller details shown on /privacidad and /terminos. PLACEHOLDERS — replace with the
   * company's real legal name, RUT, address and contact email before going live.
   */
  legal: {
    companyName: "[Razón social]",
    rut: "[RUT]",
    address: "[Domicilio], Maldonado, Uruguay",
    email: "[email de contacto]",
    lastUpdated: "30 de noviembre de 2026",
  },
  googleReviews: { rating: 4.9, count: 128, url: "https://www.google.com/maps" } as { rating: number; count: number; url: string } | null,
} as const;

export const absoluteUrl = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * Page metadata with a self-referencing canonical, Open Graph and Twitter card.
 * `title` is used as-is (aim for 50–60 chars), `description` 140–155 chars.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = SITE.ogImage,
  imageAlt,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: SITE.locale,
      url: path,
      title,
      description,
      images: [{ url: image, alt: imageAlt ?? title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Escape `<` so JSON-LD can't break out of the script tag (per Next.js docs). */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}
