"use client";

import Link from "next/link";
import { ArrowRight, Clock, MapPin, Phone, Truck } from "lucide-react";
import { useMemo } from "react";
import { COUNTRIES, countryPath, makePath, modelPath, slugify, type CountryName } from "@/lib/countries";
import { isListed, type Vehicle } from "@/lib/inventory";
import type { DealerLocation } from "@/lib/locationsData";
import { useInventory } from "@/lib/useInventory";
import { PageShell, Panel, type Crumb } from "./PageShell";
import { VehicleGrid } from "./VehicleGrid";

/** makeSlug = presentation (category), modelSlug = water type. */
export type LandingScope = { country: CountryName; makeSlug?: string; modelSlug?: string };

type LinkChip = { href: string; label: string; count: number };

/**
 * Shared layout for /uy, /ar, /agua/[country]/[make] and /agua/[country]/[make]/[model].
 * Server passes the initial (SEO) inventory; the live client listener refreshes it.
 */
export function InventoryLanding({
  scope,
  initialVehicles,
  eyebrow,
  title,
  intro,
  breadcrumb,
  chipsTitle,
  chips,
  showrooms,
  related,
}: {
  scope: LandingScope;
  initialVehicles: Vehicle[];
  eyebrow: string;
  title: string;
  intro: string;
  breadcrumb: Crumb[];
  chipsTitle?: string;
  chips?: LinkChip[];
  showrooms?: DealerLocation[];
  related?: { title: string; links: LinkChip[] };
}) {
  const { vehicles } = useInventory(initialVehicles);
  const shown = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          isListed(v) &&
          v.country === scope.country &&
          (!scope.makeSlug || slugify(v.category) === scope.makeSlug) &&
          (!scope.modelSlug || slugify(v.waterType) === scope.modelSlug),
      ),
    [vehicles, scope.country, scope.makeSlug, scope.modelSlug],
  );
  const other = COUNTRIES.find((c) => c.name !== scope.country)!;

  return (
    <PageShell eyebrow={eyebrow} title={title} intro={intro} breadcrumb={breadcrumb}>
      {chips && chips.length > 0 && (
        <nav aria-labelledby="chips-title" className="mb-4 sm:mb-8">
          <h2 id="chips-title" className="t-h2">
            {chipsTitle}
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2 sm:mt-3">
            {chips.map((c) => (
              <li key={c.href}>
                <Link
                  href={c.href}
                  className="press flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-medium text-ink transition-colors duration-150 hover:bg-black/[0.07]"
                >
                  {c.label}
                  <span className="text-[12.5px] text-muted tabular-nums">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section aria-labelledby="landing-results">
        <div className="mb-2 flex items-baseline justify-between sm:mb-4">
          <h2 id="landing-results" className="t-h2">
            Productos disponibles
          </h2>
          <p aria-live="polite" className="text-[13px] font-medium text-muted tabular-nums sm:text-[14px]">
            {shown.length} {shown.length === 1 ? "producto" : "productos"}
          </p>
        </div>
        <VehicleGrid
          cars={shown}
          emptyState={{
            hint: `En este momento no hay stock de esta presentación. Mirá el resto de los productos en ${scope.country}.`,
            actionLabel: `Ver productos en ${scope.country}`,
            onAction: () => (window.location.href = countryPath(scope.country)),
          }}
        />
      </section>

      {showrooms && showrooms.length > 0 && (
        <section aria-labelledby="showroom-title" className="mt-6 sm:mt-12">
          <h2 id="showroom-title" className="t-h2">
            {showrooms.length === 1 ? "Centro de distribución" : "Centros de distribución"} en {scope.country}
          </h2>
          <ul className="mt-2 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-6">
            {showrooms.map((l) => (
              <li key={l.id}>
                <Panel className="h-full p-5">
                  <h3 className="t-h3">
                    Manantial {l.city || l.name}
                  </h3>
                  <ul className="mt-3 flex flex-col gap-1 text-[14px]">
                    <li className="flex min-h-8 items-start gap-2">
                      <MapPin size={16} aria-hidden className="mt-0.5 shrink-0 text-muted" />
                      {l.address || `${l.city}, ${l.country}`}
                    </li>
                    <li className="flex min-h-8 items-center gap-2 tabular-nums">
                      <Phone size={16} aria-hidden className="shrink-0 text-muted" />
                      {l.phone || <span className="text-muted">Teléfono a confirmar</span>}
                    </li>
                    <li className="flex min-h-8 items-center gap-2">
                      <Clock size={16} aria-hidden className="shrink-0 text-muted" />
                      {l.hours || <span className="text-muted">Horario a confirmar</span>}
                    </li>
                  </ul>
                  <p className="mt-3 flex items-start gap-2 text-[13.5px] leading-snug text-muted">
                    <Truck size={16} aria-hidden className="mt-0.5 shrink-0 text-accent" />
                    Entregas programadas para restaurantes, hoteles y comercios.
                  </p>
                </Panel>
              </li>
            ))}
          </ul>
        </section>
      )}

      {related && related.links.length > 0 && (
        <nav aria-labelledby="related-title" className="mt-6 sm:mt-12">
          <h2 id="related-title" className="t-h2">
            {related.title}
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2 sm:mt-3">
            {related.links.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="press flex h-11 items-center gap-2 rounded-full border border-black/[0.08] px-4 text-[14px] font-medium hover:bg-surface-2">
                  {c.label}
                  <span className="text-[12.5px] text-muted tabular-nums">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-6 sm:mt-12">
        <Link href={countryPath(other.name)} className="press inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-semibold text-white">
          Ver productos en {other.name} <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </PageShell>
  );
}

export { makePath, modelPath };
