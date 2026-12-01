"use client";

import Link from "next/link";
import { ArrowRight, Droplets, FlaskConical, MapPin, Recycle, Truck, Warehouse } from "lucide-react";
import { useLocations } from "@/lib/locations";
import { useInventory } from "@/lib/useInventory";
import { isListed } from "@/lib/inventory";
import { PageShell, Panel } from "./PageShell";
import { AboutPlantSection } from "./AboutPlantSection";

export function AboutPage() {
  return (
    <PageShell
      breadcrumb={[{ name: "Inicio", href: "/" }, { name: "Sobre nosotros" }]}
      eyebrow="Sobre nosotros"
      title="Agua mineral natural para tu negocio"
      intro="Manantial envasa agua mineral natural en origen y la vende solo por mayor a restaurantes, hoteles y comercios, desde la botella de 600 ml hasta el bidón de 20 L."
    >
      <AboutPlantSection className="mb-8 sm:mb-12" panel={false} preloadImage />
      <AboutContent />
    </PageShell>
  );
}

/** Figures, distribution centres and process: shared by /about and the phone section on home/catalog. */
export function AboutContent() {
  const { vehicles } = useInventory();
  const { locations } = useLocations();
  // Each product is listed once per zone: count distinct products, not listings.
  const forSale = new Set(vehicles.filter(isListed).map((v) => v.name)).size;
  const formats = new Set(vehicles.filter(isListed).map((v) => v.category)).size;

  return (
    <>
      {/* Live figures from the catalog */}
      <dl className="grid grid-cols-3 gap-2 sm:gap-6 lg:gap-8">
        {[
          { label: "Productos en venta", value: forSale },
          { label: "Formatos", value: formats },
          { label: "Centros de distribución", value: locations.length },
        ].map(({ label, value }) => (
          <Panel key={label} className="p-4 sm:p-6">
            <dd className="text-[30px] leading-none font-bold tracking-[-0.03em] tabular-nums sm:text-[40px]">{value}</dd>
            <dt className="mt-2 text-[13px] font-medium text-muted sm:text-[14px]">{label}</dt>
          </Panel>
        ))}
      </dl>

      <section aria-labelledby="values-title" className="mt-4 sm:mt-12">
        <h2 id="values-title" className="t-h2">Cómo trabajamos</h2>
        <ul className="mt-2 sm:mt-5 grid gap-2 sm:grid-cols-2 sm:gap-6 lg:gap-8">
          {[
            { icon: Droplets, title: "Envasada en origen", body: "Agua mineral natural de manantial, embotellada en la fuente sin tratamientos que alteren su composición." },
            { icon: FlaskConical, title: "Controles de calidad", body: "Analizamos cada lote en laboratorio: composición mineral, pureza microbiológica y sellado de cada envase." },
            { icon: Recycle, title: "Envases responsables", body: "Botellas PET 100% reciclables y bidones de 20 L retornables que higienizamos y reutilizamos." },
            { icon: Truck, title: "Reparto propio", body: "Entregamos a negocios de lunes a sábado con nuestra flota, en el día y la franja horaria que coordinemos. No hacemos entregas a domicilio a particulares." },
          ].map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Panel className="flex h-full gap-4 p-5 sm:p-6">
                <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ink text-white">
                  <Icon size={20} aria-hidden />
                </span>
                <div>
                  <h3 className="t-h3">{title}</h3>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-muted">{body}</p>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="network-title" className="mt-4 sm:mt-12">
        <h2 id="network-title" className="t-h2">Centros de distribución</h2>
        <ul className="mt-2 sm:mt-5 grid gap-2 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8">
          {locations.map((l) => {
            const count = vehicles.filter((v) => v.location === l.name && isListed(v)).length;
            return (
              <li key={l.id}>
                <Panel className="flex items-center gap-4 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-surface text-ink">
                    <MapPin size={20} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="t-h3">{l.name}</h3>
                    <p className="text-[13.5px] text-muted tabular-nums">
                      {l.city ? `${l.city} · ` : ""}
                      {count} {count === 1 ? "producto" : "productos"} en stock
                    </p>
                  </div>
                  <Warehouse size={20} aria-hidden className="text-accent" />
                </Panel>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:mt-12 sm:flex-row sm:gap-3">
        <Link href="/#catalog" className="press flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-white">
          Ver el catálogo <ArrowRight size={16} aria-hidden />
        </Link>
        <Link href="/contact" className="press flex h-12 items-center justify-center rounded-full bg-surface px-6 text-[15px] font-semibold text-ink">
          Contactanos
        </Link>
      </div>
    </>
  );
}
