"use client";

import { MotionConfig } from "motion/react";
import { HeroBanner } from "./HeroBanner";
import { SiteFooter } from "./SiteFooter";
import { ChevronRight, MapPin, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CategoryChips } from "./CategoryChips";
import {
  CATEGORIES,
  DEFAULT_FILTERS,
  activeFilterCount,
  matchesFilters,
  matchesQuery,
  type CategoryFilter,
  ALL_CARS,
  mixByCategory,
  HOME_LIMIT,
  inCategory,
  type Filters,
  type Location,
} from "./data";
import { FilterSheet } from "./FilterSheet";
import { FloatingBottomNav, PENDING_TAB_KEY, TABS, type Tab } from "./FloatingBottomNav";
import { LocationSheet, NOTIFICATIONS, NotificationsSheet } from "./HeaderSheets";
import { SearchFilterBar } from "./SearchFilterBar";
import { TopHeader } from "./TopHeader";
import { AccountCard } from "./AccountCard";
import { SITE_LINKS } from "./MenuDrawer";
import Link from "next/link";
import { useInventory } from "@/lib/useInventory";
import { isListed, type Vehicle } from "@/lib/inventory";
import { DEFAULT_LOCATION } from "@/lib/locations";
import { VehicleGrid } from "./VehicleGrid";
import { InfoSections } from "./InfoSections";
import { OPEN_SECTION_EVENT } from "@/lib/infoSections";

const COLUMNS_KEY = "luxora:columns";
const readColumns = (): 1 | 2 => (localStorage.getItem(COLUMNS_KEY) === "1" ? 1 : 2);
const subscribeColumns = (cb: () => void) => {
  window.addEventListener(COLUMNS_KEY, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(COLUMNS_KEY, cb);
    window.removeEventListener("storage", cb);
  };
};

type OpenSheet = "filters" | "location" | "notifications" | null;


export function LuxoraHome({ initialVehicles }: { initialVehicles?: Vehicle[] } = {}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("home");
  /** "Productos" opens the catalog page; the other tabs switch panels here. */
  const selectTab = (t: Tab) => (t === "products" ? router.push("/productos") : setTab(t));
  const [category, setCategory] = useState<CategoryFilter>(ALL_CARS);
  const [expandedFor, setExpandedFor] = useState<CategoryFilter | null>(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [location, setLocation] = useState<Location>(DEFAULT_LOCATION);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const { vehicles } = useInventory(initialVehicles);
  // Out-of-stock products stay in the dashboard but are not listed on the storefront.
  const forSale = useMemo(() => mixByCategory(vehicles.filter(isListed)), [vehicles]);
  // Each product is stocked per market: show the chosen location's listings only.
  const inMarket = useMemo(() => forSale.filter((c) => c.location === location), [forSale, location]);
  const [unread, setUnread] = useState(NOTIFICATIONS.length);
  // Phone results layout (1 or 2 columns), remembered across visits.
  const columns = useSyncExternalStore(subscribeColumns, readColumns, () => 2 as const);
  const changeColumns = useCallback((c: 1 | 2) => {
    localStorage.setItem(COLUMNS_KEY, String(c));
    window.dispatchEvent(new Event(COLUMNS_KEY));
  }, []);

  const closeSheet = useCallback(() => setSheet(null), []);

  // A tab picked from another page's nav (e.g. the catalog) is handed over via sessionStorage.
  useEffect(() => {
    const pending = sessionStorage.getItem(PENDING_TAB_KEY);
    if (!pending) return;
    sessionStorage.removeItem(PENDING_TAB_KEY);
    if (TABS.some((t) => t.id === pending)) queueMicrotask(() => setTab(pending as Tab));
  }, []);

  // Section links (Financiación, Contacto…) from another tab: switch to Inicio, where the
  // sections render, then replay the event once they've mounted.
  useEffect(() => {
    if (tab === "home") return;
    const onOpen = (e: Event) => {
      setTab("home");
      const { detail } = e as CustomEvent;
      requestAnimationFrame(() => window.dispatchEvent(new CustomEvent(OPEN_SECTION_EVENT, { detail })));
    };
    window.addEventListener(OPEN_SECTION_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SECTION_EVENT, onOpen);
  }, [tab]);

  const countFor = useCallback(
    (f: Filters, cat: CategoryFilter = category) =>
      inMarket.filter((c) => inCategory(c, cat) && matchesQuery(c, query) && matchesFilters(c, f)).length,
    [category, query, inMarket],
  );

  const visible = useMemo(
    () => inMarket.filter((c) => inCategory(c, category) && matchesQuery(c, query) && matchesFilters(c, filters)),
    [inMarket, category, query, filters],
  );

  const filterCount = activeFilterCount(filters);
  const expanded = expandedFor === category;
  const shown = expanded ? visible : visible.slice(0, HOME_LIMIT);

  const emptyState = useMemo(() => {
    const elsewhere = CATEGORIES.find((cat) => cat !== category && countFor(filters, cat) > 0);
    if (elsewhere) {
      return {
        hint: `No hay resultados en ${category} con estos filtros, pero sí en ${elsewhere}.`,
        actionLabel: `Ver ${elsewhere}`,
        onAction: () => setCategory(elsewhere),
      };
    }
    return {
      hint: "Probá con otra búsqueda o ajustá los filtros.",
      actionLabel: "Borrar búsqueda y filtros",
      onAction: () => {
        setQuery("");
        setFilters(DEFAULT_FILTERS);
      },
    };
  }, [category, filters, countFor]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="@container min-h-dvh bg-white">
        {/* Same single-column layout at every size; the column widens on tablet/desktop */}
        <div className="relative mx-auto w-full max-w-[1440px]">
          <div>
            <main className="px-2 pb-[calc(env(safe-area-inset-bottom)+112px)] sm:px-6 sm:pb-32 lg:px-8 lg:pb-16">
              <TopHeader
                location={location}
                unreadCount={unread}
                titleIsH1={tab === "home"}
                onHero={tab === "home"}
                onLocationClick={() => setSheet("location")}
                onNotificationsClick={() => {
                  setSheet("notifications");
                  setUnread(0);
                }}
              />

              {tab === "home" ? (
                <>
                  {/* Full-width hero: headline + 3-size bottle showcase */}
                  <HeroBanner location={location} onBrowse={scrollToResults} />

                  {/*
                    Phone: wrapper is display:contents so the search bar's sticky containing block is <main>,
                    letting it stay pinned under the sticky top bar while the page scrolls.
                    Desktop: search takes half the row, category pills share the other half.
                  */}
                  <div className="max-sm:contents sm:mt-6 lg:flex lg:items-center lg:gap-6">
                    <div className="mt-2 max-sm:sticky max-sm:top-[calc(max(8px,env(safe-area-inset-top))+52px)] max-sm:z-20 max-sm:pb-2 max-sm:-mx-2 max-sm:bg-white/90 max-sm:px-2 max-sm:backdrop-blur-xl max-sm:backdrop-saturate-150 sm:mt-0 lg:w-1/2 lg:shrink-0">
                      <SearchFilterBar
                        query={query}
                        onQueryChange={setQuery}
                        activeFilters={filterCount}
                        onFilterClick={() => setSheet("filters")}
                        columns={columns}
                        onColumnsChange={changeColumns}
                      />
                    </div>

                    <div className="-mt-1 sm:mt-3 lg:mt-0 lg:min-w-0 lg:flex-1">
                      <CategoryChips value={category} onChange={setCategory} />
                    </div>
                  </div>

                  <section id="catalog" aria-labelledby="results-title" className="mt-1 scroll-mt-2 sm:mt-6 sm:scroll-mt-4 lg:scroll-mt-24">
                    <div className="mb-2 flex items-baseline justify-between sm:mb-4">
                      <h2 id="results-title" className="t-h2">
                        {category === ALL_CARS ? "Productos" : `Presentación ${category}`}
                      </h2>
                      <p aria-live="polite" className="text-[13px] font-medium text-muted tabular-nums sm:text-[14px]">
                        {visible.length} {visible.length === 1 ? "producto" : "productos"}
                      </p>
                    </div>
                    <VehicleGrid cars={shown} emptyState={emptyState} columns={columns} />
                    {visible.length > shown.length && (
                      <div className="mt-2 flex justify-center sm:mt-8">
                        <button
                          type="button"
                          onClick={() => setExpandedFor(category)}
                          className="press h-11 rounded-full bg-surface px-5 text-[14px] font-semibold text-ink tabular-nums"
                        >
                          Ver los {visible.length} productos
                        </button>
                      </div>
                    )}
                  </section>

                  <InfoSections />
                </>
              ) : (
                tab === "profile" ? <ProfileTab /> : <ZonesTab />
              )}

              <SiteFooter
                category={category}
                onCategory={(c) => {
                  setTab("home");
                  setCategory(c);
                  scrollToResults();
                }}
              />
            </main>
          </div>

          <FloatingBottomNav value={tab} onChange={selectTab} glass={tab === "home"} />

          <FilterSheet
            open={sheet === "filters"}
            onClose={closeSheet}
            value={filters}
            countFor={countFor}
            onApply={(f) => {
              setFilters(f);
              setSheet(null);
            }}
          />

          <LocationSheet open={sheet === "location"} onClose={closeSheet} value={location} onChange={setLocation} cars={forSale} />
          <NotificationsSheet open={sheet === "notifications"} onClose={closeSheet} />

        </div>
      </div>
    </MotionConfig>
  );
}

function scrollToResults() {
  // Wait a frame so a tab switch has rendered the grid first.
  requestAnimationFrame(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("results-title")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  });
}

function ProfileTab() {
  return (
    <section aria-labelledby="profile-title" className="mt-2 sm:mt-8">
      <h1 id="profile-title" className="t-h1-page">Perfil</h1>
      <p className="mt-1 text-[14.5px] text-muted">Tu cuenta y accesos rápidos.</p>
      <div className="mt-2 max-w-[560px] sm:mt-5">
        <AccountCard />
      </div>
      <nav aria-label="Accesos rápidos" className="mt-2 max-w-[560px] sm:mt-4">
        <ul className="overflow-hidden rounded-[18px] border border-black/[0.06] bg-white">
          {SITE_LINKS.map(({ href, label, description, icon: Icon }) => (
            <li key={href} className="border-t border-black/[0.05] first:border-t-0">
              <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-2 transition-colors duration-150 hover:bg-surface-2">
                <Icon size={19} aria-hidden className="shrink-0 text-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] font-semibold">{label}</span>
                  <span className="block truncate text-[13px] text-muted">{description}</span>
                </span>
                <ChevronRight size={18} aria-hidden className="shrink-0 text-muted-2" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}

/** Delivery zones along the coast. */
const ZONES = [
  { name: "Montevideo", detail: "Toda la ciudad y Ciudad de la Costa. Entregas de lunes a sábado." },
  { name: "Maldonado", detail: "Maldonado, Punta del Este, La Barra y José Ignacio. Refuerzo en temporada." },
  { name: "Rocha", detail: "La Paloma, La Pedrera, Punta del Diablo y Rocha capital." },
];

function ZonesTab() {
  return (
    <section aria-labelledby="zones-title" className="mt-2 sm:mt-8">
      <h1 id="zones-title" className="t-h1-page">Zonas de entrega</h1>
      <p className="mt-1 max-w-[520px] text-[14.5px] text-muted">
        Entregas programadas para restaurantes, hoteles y comercios en la costa.
      </p>
      <ul className="mt-4 grid max-w-[760px] gap-2 sm:mt-6 sm:grid-cols-3 sm:gap-3">
        {ZONES.map((z) => (
          <li key={z.name} className="rounded-[18px] border border-black/[0.06] bg-white p-4">
            <p className="flex items-center gap-1.5 text-[16px] font-semibold">
              <MapPin size={16} strokeWidth={2.25} aria-hidden className="text-accent" />
              {z.name}
            </p>
            <p className="mt-1 text-[13.5px] leading-snug text-muted">{z.detail}</p>
          </li>
        ))}
      </ul>
      <Link
        href="/contact"
        className="press mt-5 inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-semibold text-white"
      >
        <MessageCircle size={16} strokeWidth={2.25} aria-hidden />
        Consultar por tu zona
      </Link>
    </section>
  );
}
