import type { Viewport } from "next";
import { LuxoraHome } from "@/components/luxora/LuxoraHome";
import { getListedVehicles, getPublicLocations } from "@/lib/serverInventory";
import { absoluteUrl, jsonLd, pageMetadata, SITE } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Agua mineral por mayor para restaurantes y hoteles | Manantial",
  description:
    "Venta mayorista de agua mineral natural para restaurantes, hoteles y comercios: botellas de 600 ml y 1 L, bidones de 6 L y 20 L. Montevideo, Canelones, Maldonado y Rocha.",
  path: "/",
});

// Browser chrome matches the hero before hydration (TopHeader keeps it in sync on scroll).
export const viewport: Viewport = {
  themeColor: [
    { media: "(max-width: 639px)", color: "#0A4C86" },
    { media: "(min-width: 640px) and (max-width: 1023px)", color: "#ffffff" },
    { media: "(min-width: 1024px)", color: "#0A4C86" },
  ],
};

export default async function Home() {
  // Server-rendered inventory so the grid is in the initial HTML for crawlers.
  const [vehicles, locations] = await Promise.all([getListedVehicles(), getPublicLocations()]);

  const organization = {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": absoluteUrl("/#store"),
    name: SITE.name,
    url: SITE.url,
    logo: absoluteUrl("/favicon.ico"),
    image: absoluteUrl(SITE.ogImage),
    description: SITE.description,
    areaServed: SITE.areaServed.map((name) => ({ "@type": "Country", name })),
    department: locations.map((l) => ({
      "@type": "Store",
      name: `${SITE.name} ${l.name}`,
      address: { "@type": "PostalAddress", addressLocality: l.city || undefined, addressCountry: l.name, streetAddress: l.address || undefined },
      telephone: l.phone || undefined,
    })),
  };
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    inLanguage: "es-UY",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organization)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(website)} />
      <LuxoraHome initialVehicles={vehicles} />
    </>
  );
}
