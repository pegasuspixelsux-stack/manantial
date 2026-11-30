import type { Metadata } from "next";
import { Suspense } from "react";
import { CarDetail, CarDetailSkeleton } from "@/components/luxora/CarDetail";
import { formatPrice, formatPricePerLiter, formatVolume, packLabel, vehicleAlt, vehicleTitle, type Vehicle } from "@/lib/inventory";
import { getAllVehicles, getListedVehicles, getPublicVehicle } from "@/lib/serverInventory";
import { breadcrumbLd, jsonLd, pageMetadata, SITE } from "@/lib/site";
import { carLd, clampDescription } from "@/lib/seo";
import { countryPath, makePath } from "@/lib/countries";

/** Prerender every published product (out-of-stock ones keep a page that shows "Sin stock"). */
export async function generateStaticParams() {
  return (await getAllVehicles()).filter((v) => v.published !== false).map((v) => ({ id: v.id }));
}

function seoTitle(v: Vehicle) {
  const withPlace = `${vehicleTitle(v)} en ${v.country} | ${SITE.name}`;
  if (withPlace.length <= 60) return withPlace;
  const t = `${vehicleTitle(v)} | ${SITE.name}`;
  return t.length <= 60 ? t : vehicleTitle(v);
}

function seoDescription(v: Vehicle) {
  const d =
    `${vehicleTitle(v)} ${v.brand}: ${packLabel(v).toLowerCase()} de ${formatVolume(v.volumeMl)}, ${v.container.toLowerCase()}. ` +
    `${formatPrice(v.price)} (${formatPricePerLiter(v)}). ${v.status === "sold" ? "Sin stock por ahora" : "Envío a domicilio"} en ${v.city ? `${v.city}, ` : ""}${v.country}.`;
  return clampDescription(d);
}

export async function generateMetadata({ params }: PageProps<"/productos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const v = await getPublicVehicle(id);
  if (!v) return { title: { absolute: `Producto no disponible | ${SITE.name}` }, robots: { index: false, follow: true } };
  const meta = pageMetadata({
    title: v.status === "sold" ? `${vehicleTitle(v)} (sin stock) | ${SITE.name}` : seoTitle(v),
    description: seoDescription(v),
    path: `/productos/${v.id}`,
    image: v.images[0] ?? SITE.ogImage,
    imageAlt: vehicleAlt(v),
  });
  // Out-of-stock products keep a helpful page (no 404 dead end) but drop out of the index; links stay followable.
  return v.status === "sold" ? { ...meta, robots: { index: false, follow: true } } : meta;
}

// Not async: params are awaited inside the Suspense boundary so the shell stays static.
export default function CarPage({ params }: PageProps<"/productos/[id]">) {
  return (
    <Suspense fallback={<CarDetailSkeleton />}>
      {params.then(({ id }) => (
        <CarRoute id={id} />
      ))}
    </Suspense>
  );
}

async function CarRoute({ id }: { id: string }) {
  const [vehicle, listed] = await Promise.all([getPublicVehicle(id), getListedVehicles()]);
  // Server-rendered product + related products so content, price and specs are in the initial HTML.
  const initial = vehicle ? [vehicle, ...listed.filter((v) => v.id !== vehicle.id)] : listed;

  return (
    <>
      {vehicle && (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(carLd(vehicle))} />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={jsonLd(
              breadcrumbLd([
                { name: "Inicio", path: "/" },
                { name: vehicle.country, path: countryPath(vehicle.country) },
                { name: vehicle.category, path: makePath(vehicle.country, vehicle.category) },
                { name: vehicleTitle(vehicle), path: `/productos/${vehicle.id}` },
              ]),
            )}
          />
        </>
      )}
      <CarDetail id={id} initialVehicles={initial} />
    </>
  );
}
