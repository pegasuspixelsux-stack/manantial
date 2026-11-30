import { notFound } from "next/navigation";
import { InventoryLanding } from "@/components/luxora/InventoryLanding";
import { countryByCode, countryPath, isCountryCode, makePath, modelPath, slugify, type CountryCode } from "@/lib/countries";
import type { Vehicle } from "@/lib/inventory";
import { getListedVehicles, getPublicLocations } from "@/lib/serverInventory";
import { autosLabel, clampDescription, groupByMake, inCountry, inventoryFacts, vehicleListLd } from "@/lib/seo";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

type Scope = { country: string; make: string; model?: string };

/** Resolve slugs to the real (display) names and the matching listed vehicles. */
async function resolve({ country, make, model }: Scope) {
  if (!isCountryCode(country)) return null;
  const c = countryByCode(country);
  const inMarket = inCountry(await getListedVehicles(), c.name);
  const byMake = inMarket.filter((v) => slugify(v.category) === make);
  if (byMake.length === 0) return null;
  const makeName: string = byMake[0].category;
  if (!model) return { code: country as CountryCode, country: c.name, makeName, modelName: null, vehicles: byMake, byMake };
  const byModel = byMake.filter((v) => slugify(v.waterType) === model);
  if (byModel.length === 0) return null;
  return { code: country as CountryCode, country: c.name, makeName, modelName: byModel[0].waterType as string, vehicles: byModel, byMake };
}

/** Every country/presentation (and presentation/water type) pair that currently has stock. */
export async function makeModelParams(withModel: boolean) {
  const out = new Map<string, Scope>();
  for (const v of await getListedVehicles()) {
    const country = v.country === "Argentina" ? "ar" : "uy";
    const s: Scope = { country, make: slugify(v.category), ...(withModel ? { model: slugify(v.waterType) } : {}) };
    out.set(JSON.stringify(s), s);
  }
  return [...out.values()];
}

export async function makeModelMetadata(scope: Scope) {
  const r = await resolve(scope);
  if (!r) return { title: { absolute: "Página no encontrada | Manantial" }, robots: { index: false, follow: true } };
  const label = r.modelName ? `${r.makeName} ${r.modelName}` : r.makeName;
  const facts = inventoryFacts(r.vehicles)!;
  const path = r.modelName ? modelPath(r.country, r.makeName, r.modelName) : makePath(r.country, r.makeName);
  const title = `Agua mineral ${label} en ${r.country} | Manantial`;
  return pageMetadata({
    title: title.length <= 60 ? title : `${label} en ${r.country} | Manantial`,
    description: clampDescription(
      `Agua mineral Manantial ${label} en ${r.country}: ${autosLabel(facts.count)}, ${facts.priceText}. Entregas programadas para restaurantes, hoteles y comercios.`,
    ),
    path,
    image: r.vehicles[0]?.images[0],
  });
}

export async function MakeModelServer({ scope }: { scope: Scope }) {
  const r = await resolve(scope);
  if (!r) notFound();
  const locations = await getPublicLocations();
  const label = r.modelName ? `${r.makeName} ${r.modelName}` : r.makeName;
  const facts = inventoryFacts(r.vehicles)!;
  const path = r.modelName ? modelPath(r.country, r.makeName, r.modelName) : makePath(r.country, r.makeName);
  const cities = [...new Set(r.vehicles.map((v) => v.city).filter(Boolean))].join(" y ");

  const intro =
    `${autosLabel(facts.count)} ${label} ${facts.count === 1 ? "disponible" : "disponibles"} en ${r.country}` +
    `${cities ? ` (${cities})` : ""}, ${facts.priceText}. Entregas programadas para tu negocio.`;

  const makes = groupByMake(r.byMake);
  const models = makes[0]?.models ?? [];
  const otherMakes = groupByMake(inCountry(await getListedVehicles(), r.country)).filter((m) => m.slug !== slugify(r.makeName));

  const crumbs = [
    { name: "Inicio", path: "/" },
    { name: r.country, path: countryPath(r.country) },
    { name: r.makeName, path: makePath(r.country, r.makeName) },
    ...(r.modelName ? [{ name: r.modelName, path }] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(crumbs))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(vehicleListLd(`Agua mineral ${label} en ${r.country}`, path, r.vehicles))} />
      <InventoryLanding
        scope={{ country: r.country, makeSlug: slugify(r.makeName), modelSlug: r.modelName ? slugify(r.modelName) : undefined }}
        initialVehicles={r.vehicles as Vehicle[]}
        eyebrow={`${r.makeName} · ${r.country}`}
        title={`Agua mineral ${label} en ${r.country}`}
        intro={intro}
        breadcrumb={crumbs.map((c, i) => ({ name: c.name, href: i < crumbs.length - 1 ? c.path : undefined }))}
        chipsTitle={r.modelName ? undefined : `Tipos de agua en ${r.makeName}`}
        chips={r.modelName ? undefined : models.map((m) => ({ href: modelPath(r.country, r.makeName, m.model), label: m.model, count: m.count }))}
        showrooms={locations.filter((l) => l.country === r.country)}
        related={
          r.modelName
            ? {
                title: `Otros tipos de agua en ${r.makeName}`,
                links: models.filter((m) => m.slug !== slugify(r.modelName!)).map((m) => ({ href: modelPath(r.country, r.makeName, m.model), label: m.model, count: m.count })),
              }
            : { title: `Otras presentaciones en ${r.country}`, links: otherMakes.map((m) => ({ href: makePath(r.country, m.make), label: m.make, count: m.count })) }
        }
      />
    </>
  );
}

export { countryByCode };
