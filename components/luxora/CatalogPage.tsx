"use client";

import { MotionConfig } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { isListed, type Vehicle } from "@/lib/inventory";
import { DEFAULT_LOCATION } from "@/lib/locations";
import { useInventory } from "@/lib/useInventory";
import { AdvancedSearch, DEFAULT_ADVANCED, type AdvancedQuery } from "./AdvancedSearch";
import { CategoryChips } from "./CategoryChips";
import { totalLiters } from "@/lib/inventory";
import { ALL_CARS, CATEGORIES, inCategory, matchesPack, matchesQuery, mixByCategory, type CategoryFilter, type Location } from "./data";
import { FloatingBottomNav, PENDING_TAB_KEY } from "./FloatingBottomNav";
import { LocationSheet, NOTIFICATIONS, NotificationsSheet } from "./HeaderSheets";
import { InfoSections } from "./InfoSections";
import { Breadcrumb } from "./PageShell";
import { SiteFooter } from "./SiteFooter";
import { TopHeader } from "./TopHeader";
import { VehicleGrid } from "./VehicleGrid";

export function CatalogPage({ initialVehicles }: { initialVehicles: Vehicle[] }) {
  const router = useRouter();
  const { vehicles } = useInventory(initialVehicles);
  const [category, setCategory] = useState<CategoryFilter>(ALL_CARS);
  const [search, setSearch] = useState<AdvancedQuery>(DEFAULT_ADVANCED);
  const [location, setLocation] = useState<Location>(DEFAULT_LOCATION);
  const [sheet, setSheet] = useState<"location" | "notifications" | null>(null);
  const [unread, setUnread] = useState(NOTIFICATIONS.length);

  const listed = useMemo(() => mixByCategory(vehicles.filter(isListed)), [vehicles]);
  const locations = useMemo(() => [...new Set(listed.map((v) => v.location))].sort(), [listed]);

  const shown = useMemo(() => {
    const s = search;
    const out = listed.filter(
      (v) =>
        inCategory(v, category) &&
        matchesQuery(v, s.query) &&
        (!s.waterType || v.waterType === s.waterType) &&
        matchesPack(v, s.pack) &&
        (s.maxPrice === null || v.price <= s.maxPrice) &&
        // Prices and stock are per market: default to the location picked in the header.
        v.location === (s.location || location) &&
        (!s.featuredOnly || v.featured),
    );
    switch (s.sort) {
      case "newest":
        return out.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      case "price-asc":
        return out.sort((a, b) => a.price - b.price);
      case "price-desc":
        return out.sort((a, b) => b.price - a.price);
      case "liter-asc":
        return out.sort((a, b) => a.price / totalLiters(a) - b.price / totalLiters(b));
      case "volume-asc":
        return out.sort((a, b) => a.volumeMl - b.volumeMl || a.packSize - b.packSize);
      case "volume-desc":
        return out.sort((a, b) => b.volumeMl - a.volumeMl || b.packSize - a.packSize);
      default:
        // Relevance: presentation order (600 ml → 20 L), featured first within each.
        return out.sort(
          (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || Number(b.featured) - Number(a.featured),
        );
    }
  }, [listed, category, search, location]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="@container min-h-dvh bg-white">
        <div className="relative mx-auto w-full max-w-[1440px]">
          <main className="px-2 pb-[calc(env(safe-area-inset-bottom)+112px)] sm:px-6 sm:pb-32 lg:px-8 lg:pb-16">
            {/* Same top bar as the homepage (title is not the h1 here) */}
            <TopHeader
              location={location}
              unreadCount={unread}
              titleIsH1={false}
              onLocationClick={() => setSheet("location")}
              onNotificationsClick={() => {
                setSheet("notifications");
                setUnread(0);
              }}
            />

            <div className="mt-1 sm:mt-4">
              <Breadcrumb items={[{ name: "Inicio", href: "/" }, { name: "Catálogo" }]} />
              <p className="mt-1 text-[12px] font-semibold tracking-[0.16em] text-muted uppercase sm:text-[13px]">Catálogo</p>
              <h1 className="t-h1-page mt-1 max-w-[22ch]">Agua mineral en todos los formatos</h1>
              <p className="t-lead mt-2 sm:mt-3">
                Botellas de 600 ml y 1 L, bidón de 6 L y bidón de 20 L para dispenser. Precios y stock de{" "}
                {search.location || location}.
              </p>
            </div>

            <div className="mt-4 sm:mt-8">
              <AdvancedSearch
                value={search}
                onChange={setSearch}
                locations={locations}
                resultCount={shown.length}
              />
            </div>

            <div className="mt-2 sm:mt-4">
              <CategoryChips value={category} onChange={setCategory} />
            </div>

            <section aria-labelledby="catalog-results" className="mt-1 sm:mt-4">
              <div className="mb-2 flex items-baseline justify-between sm:mb-4">
                <h2 id="catalog-results" className="t-h2">
                  {category === ALL_CARS ? "Todos los productos" : `Presentación ${category}`}
                </h2>
                <p aria-live="polite" className="text-[13px] font-medium text-muted tabular-nums sm:text-[14px]">
                  {shown.length} {shown.length === 1 ? "producto" : "productos"}
                </p>
              </div>
              <VehicleGrid
                cars={shown}
                emptyState={{
                  hint: "Ningún producto coincide con esta búsqueda.",
                  actionLabel: "Borrar búsqueda y filtros",
                  onAction: () => {
                    setSearch(DEFAULT_ADVANCED);
                    setCategory(ALL_CARS);
                  },
                }}
              />
            </section>

            <InfoSections />
            <SiteFooter />
          </main>
        </div>

        {/* Same nav as the homepage; its tabs live on "/", so selecting one goes there. */}
        <FloatingBottomNav
          value="products"
          onChange={(t) => {
            if (t === "products") return;
            if (t !== "home") sessionStorage.setItem(PENDING_TAB_KEY, t);
            router.push("/");
          }}
        />

        <LocationSheet open={sheet === "location"} onClose={() => setSheet(null)} value={location} onChange={setLocation} cars={listed} />
        <NotificationsSheet open={sheet === "notifications"} onClose={() => setSheet(null)} />
      </div>
    </MotionConfig>
  );
}
