import { InventoryLanding } from "@/components/luxora/InventoryLanding";
import { countryByCode, makePath, type CountryCode } from "@/lib/countries";
import { getListedVehicles, getPublicLocations } from "@/lib/serverInventory";
import { autosLabel, clampDescription, groupByMake, inCountry, inventoryFacts, vehicleListLd } from "@/lib/seo";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export function countryMetadata(code: CountryCode) {
  const { name } = countryByCode(code);
  return pageMetadata({
    title: `Agua mineral para negocios en ${name} | Manantial`,
    description: clampDescription(
      `Agua mineral natural Manantial en ${name}: botellas de 600 ml y 1 L, bidones de 6 L y 20 L con entregas programadas para restaurantes, hoteles y comercios.`,
    ),
    path: `/${code}`,
  });
}

/** /uy and /ar: products, presentations and distribution points for one market. */
export async function CountryLandingServer({ code }: { code: CountryCode }) {
  const { name } = countryByCode(code);
  const [all, locations] = await Promise.all([getListedVehicles(), getPublicLocations()]);
  const vehicles = inCountry(all, name);
  const facts = inventoryFacts(vehicles);
  const makes = groupByMake(vehicles);
  const showrooms = locations.filter((l) => l.country === name);
  const cities = [...new Set(showrooms.map((l) => l.city).filter(Boolean))].join(" y ");

  const intro = facts
    ? `${autosLabel(facts.count)} en ${facts.formatsText}${cities ? `, con entregas desde ${cities}` : ""}, ${facts.priceText}.`
    : `Pronto vamos a tener productos disponibles en ${name}.`;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name, path: `/${code}` }]))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(vehicleListLd(`Agua mineral Manantial en ${name}`, `/${code}`, vehicles))} />
      <InventoryLanding
        scope={{ country: name }}
        initialVehicles={vehicles}
        eyebrow={name}
        title={`Agua mineral para tu negocio en ${name}`}
        intro={intro}
        breadcrumb={[{ name: "Inicio", href: "/" }, { name }]}
        chipsTitle="Presentaciones"
        chips={makes.map((m) => ({ href: makePath(name, m.make), label: m.make, count: m.count }))}
        showrooms={showrooms}
      />
    </>
  );
}
