import { CatalogPage } from "@/components/luxora/CatalogPage";
import { vehicleTitle } from "@/lib/inventory";
import { getListedVehicles } from "@/lib/serverInventory";
import { absoluteUrl, breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Catálogo de agua mineral: botellas y bidones | Manantial",
  description:
    "Agua mineral natural sin gas en botellas de 600 ml y 1 L, bidón de 6 L y bidón de 20 L para dispenser. Con envío a domicilio.",
  path: "/productos",
});

export default async function Page() {
  const vehicles = await getListedVehicles();
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Agua mineral a la venta",
    numberOfItems: vehicles.length,
    itemListElement: vehicles.map((v, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(`/productos/${v.id}`),
      name: vehicleTitle(v),
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Catálogo", path: "/productos" }]))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(itemList)} />
      <CatalogPage initialVehicles={vehicles} />
    </>
  );
}
