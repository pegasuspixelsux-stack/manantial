import type { MetadataRoute } from "next";
import { COUNTRIES, makePath, modelPath } from "@/lib/countries";
import type { Vehicle } from "@/lib/inventory";
import { getAllVehicles } from "@/lib/serverInventory";
import { groupByMake } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

const newest = (vs: Vehicle[]) => vs.reduce<Date>((d, v) => (v.createdAt > d ? v.createdAt : d), new Date(0));
const lastmodOf = (vs: Vehicle[]) => {
  const d = newest(vs);
  return d.getTime() > 0 ? d : new Date();
};
const img = (src: string) => (src.startsWith("/") ? absoluteUrl(src) : src);

/**
 * Public pages, country landings, make/model pages and every active listing.
 * `lastmod` = newest listing in each set, so crawlers revisit pages that changed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listed = (await getAllVehicles()).filter((v) => v.published !== false && v.status !== "sold");
  const siteLastmod = lastmodOf(listed);

  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: siteLastmod, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/productos"), lastModified: siteLastmod, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/calculadora"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
  ];

  const markets: MetadataRoute.Sitemap = [];
  for (const c of COUNTRIES) {
    const inMarket = listed.filter((v) => v.country === c.name);
    if (inMarket.length === 0) continue;
    markets.push({ url: absoluteUrl(`/${c.code}`), lastModified: lastmodOf(inMarket), changeFrequency: "daily", priority: 0.9 });
    for (const m of groupByMake(inMarket)) {
      const byMake = inMarket.filter((v) => v.category === m.make);
      markets.push({ url: absoluteUrl(makePath(c.name, m.make)), lastModified: lastmodOf(byMake), changeFrequency: "weekly", priority: 0.7 });
      for (const mo of m.models) {
        const byModel = byMake.filter((v) => v.waterType === mo.model);
        markets.push({ url: absoluteUrl(modelPath(c.name, m.make, mo.model)), lastModified: lastmodOf(byModel), changeFrequency: "weekly", priority: 0.6 });
      }
    }
  }

  const cars: MetadataRoute.Sitemap = listed.map((v) => ({
    url: absoluteUrl(`/productos/${v.id}`),
    lastModified: v.createdAt,
    changeFrequency: "weekly",
    priority: 0.8,
    images: v.images.filter(Boolean).map(img),
  }));

  return [...pages, ...markets, ...cars];
}
