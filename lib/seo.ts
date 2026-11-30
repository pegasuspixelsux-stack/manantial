/** Server-safe SEO helpers: schema.org builders and inventory summaries. */
import { slugify, type CountryName } from "./countries";
import { formatPrice, formatVolume, packLabel, vehicleFullName, type Vehicle } from "./inventory";
import { absoluteUrl, SITE } from "./site";

const imageUrl = (src: string) => (src.startsWith("/") ? absoluteUrl(src) : src);

/** schema.org Product + Offer, mirroring the visible page content. */
export function carLd(v: Vehicle, withContext = true) {
  const url = absoluteUrl(`/productos/${v.id}`);
  const availability =
    v.status === "sold" ? "https://schema.org/OutOfStock" : v.status === "reserved" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock";
  return {
    ...(withContext ? { "@context": "https://schema.org" } : {}),
    "@type": "Product",
    "@id": `${url}#product`,
    name: vehicleFullName(v),
    url,
    image: v.images.filter(Boolean).map(imageUrl),
    description: v.description || undefined,
    brand: { "@type": "Brand", name: v.brand },
    sku: v.sku,
    category: `Agua mineral > ${v.category}`,
    size: `${packLabel(v)} · ${formatVolume(v.volumeMl)}`,
    additionalProperty: [
      { "@type": "PropertyValue", name: "Tipo de agua", value: v.waterType },
      { "@type": "PropertyValue", name: "Envase", value: v.container },
    ],
    offers: {
      "@type": "Offer",
      url,
      price: v.price,
      priceCurrency: "UYU",
      availability,
      itemCondition: "https://schema.org/NewCondition",
      areaServed: { "@type": "Country", name: v.country },
      seller: {
        "@type": "Store",
        name: v.dealerName,
        address: { "@type": "PostalAddress", addressLocality: v.city || undefined, addressCountry: v.country },
      },
    },
  };
}

/** ItemList of Product/Offer entries for listing pages. */
export function vehicleListLd(name: string, path: string, vehicles: Vehicle[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: absoluteUrl(path),
    numberOfItems: vehicles.length,
    itemListElement: vehicles.map((v, i) => ({ "@type": "ListItem", position: i + 1, item: carLd(v, false) })),
  };
}

/** "model" = water type within a presentation ("make"). */
export type ModelGroup = { model: string; slug: string; count: number };
export type MakeGroup = { make: string; slug: string; count: number; models: ModelGroup[] };

/** Presentations (catalog order) with their water types, for internal links. */
export function groupByMake(vehicles: Vehicle[]): MakeGroup[] {
  const map = new Map<string, MakeGroup>();
  for (const v of vehicles) {
    const slug = slugify(v.category);
    const g = map.get(slug) ?? { make: v.category, slug, count: 0, models: [] };
    g.count++;
    const mslug = slugify(v.waterType);
    const m = g.models.find((x) => x.slug === mslug);
    if (m) m.count++;
    else g.models.push({ model: v.waterType, slug: mslug, count: 1 });
    map.set(slug, g);
  }
  return [...map.values()];
}

/** Concise, factual summary for listing pages (price range and formats). */
export function inventoryFacts(vehicles: Vehicle[]) {
  if (vehicles.length === 0) return null;
  const prices = vehicles.map((v) => v.price);
  const range = (a: string, b: string) => (a === b ? a : `de ${a} a ${b}`);
  const priceFrom = formatPrice(Math.min(...prices));
  const priceTo = formatPrice(Math.max(...prices));
  const formats = [...new Set(vehicles.map((v) => formatVolume(v.volumeMl)))];
  return {
    count: vehicles.length,
    priceFrom,
    priceTo,
    /** "de US$ 0,90 a US$ 12,90" or "US$ 4,50" */
    priceText: range(priceFrom, priceTo),
    /** "600 ml, 1,5 L y 20 L" */
    formatsText: formats.length > 1 ? `${formats.slice(0, -1).join(", ")} y ${formats.at(-1)}` : formats[0],
    hasPacks: vehicles.some((v) => v.packSize > 1),
  };
}

export const autosLabel = (n: number) => `${n} ${n === 1 ? "producto" : "productos"}`;

/** Keep meta descriptions within ~155 chars on a word boundary. */
export function clampDescription(d: string, max = 155) {
  return d.length <= max ? d : `${d.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export const inCountry = (vehicles: Vehicle[], country: CountryName) => vehicles.filter((v) => v.country === country);

export { SITE };
