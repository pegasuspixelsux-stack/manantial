"use client";

import { MotionConfig } from "motion/react";
import { HeroBanner } from "./HeroBanner";
import { SiteFooter } from "./SiteFooter";
import { ChevronRight, MapPin, MessageCircle } from "lucide-react";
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
import { SITE_LINKS } from "./MenuDrawer";
import Link from "next/link";
import { useInventory } from "@/lib/useInventory";
import { OPEN_CUSTOMER_LOGIN_EVENT, openCustomerLogin, signOutCustomer, useCustomer } from "@/lib/customerSession";
import { useSessionUser } from "@/lib/useSession";
import { isListed, type Vehicle } from "@/lib/inventory";
import { DEFAULT_LOCATION } from "@/lib/locations";
import { VehicleGrid } from "./VehicleGrid";
import { InfoSections } from "./InfoSections";
import { WaterBackdrop } from "./WaterBackdrop";
import { AboutPlantSection } from "./AboutPlantSection";
import { FaqSection, HowWeWorkSection } from "./HowWeWorkSection";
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
  const [tab, setTab] = useState<Tab>("home");
  const customer = useCustomer();
  // "Ingresar" (footer, menu, Perfil) while on another tab: return to the main tab so the hero can open the login.
  useEffect(() => {
    const toHome = () => setTab("home");
    window.addEventListener(OPEN_CUSTOMER_LOGIN_EVENT, toHome);
    return () => window.removeEventListener(OPEN_CUSTOMER_LOGIN_EVENT, toHome);
  }, []);
  /** "Productos" scrolls to the catalog section (there is no separate catalog page); the other tabs switch panels. */
  const selectTab = (t: Tab) => {
    if (t === "products") {
      // Catalog: stop with the search bar right under the top nav.
      setTab("home");
      requestAnimationFrame(scrollToCatalogSearch);
      return;
    }
    setTab(t);
    // Zonas / Perfil: bring the panel's top right under the top nav (Inicio: back to the top).
    requestAnimationFrame(() => {
      if (t === "home") return smoothScrollTo(0);
      const panel = document.querySelector(`section[aria-labelledby="${t === "zones" ? "zones-title" : "profile-title"}"]`);
      if (panel) smoothScrollTo(window.scrollY + panel.getBoundingClientRect().top - navBottom() - 8);
    });
  };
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
      <div className="@container min-h-dvh">
        <WaterBackdrop />
        {/* Same single-column layout at every size; the column widens on tablet/desktop */}
        <div className="relative mx-auto w-full max-w-[1440px]">
          <div>
            <main className="px-2 pb-[calc(env(safe-area-inset-bottom)+128px)] sm:px-6 sm:pb-36 lg:px-8 lg:pb-16">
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
                  <HeroBanner onCustomerSignedIn={() => requestAnimationFrame(scrollToCatalogBelowSearch)} />

                  {/*
                    Phone: wrapper is display:contents so the search bar's sticky containing block is <main>,
                    letting it stay pinned under the sticky top bar while the page scrolls.
                    Desktop: search takes half the row, category pills share the other half.
                  */}
                  <div className="max-sm:contents sm:glass sm:mt-6 sm:rounded-[28px] sm:p-3 lg:flex lg:items-center lg:gap-6 lg:rounded-full lg:p-2 lg:pr-5">
                    <div id="catalog-search" className="max-sm:glass max-sm:sticky max-sm:top-[calc(max(8px,env(safe-area-inset-top))+52px)] max-sm:z-20 max-sm:mt-3 max-sm:rounded-[26px] max-sm:p-1.5 lg:w-1/2 lg:shrink-0">
                      <SearchFilterBar
                        query={query}
                        onQueryChange={setQuery}
                        activeFilters={filterCount}
                        onFilterClick={() => setSheet("filters")}
                        columns={columns}
                        onColumnsChange={changeColumns}
                      />
                    </div>

                    <div id="catalog-filters" className="max-sm:glass max-sm:mt-2 max-sm:rounded-full max-sm:px-3 sm:mt-3 lg:mt-0 lg:min-w-0 lg:flex-1">
                      <CategoryChips value={category} onChange={setCategory} />
                    </div>
                  </div>

                  <section id="catalog" aria-labelledby="results-title" className="glass mt-2 scroll-mt-2 rounded-[22px] p-2.5 sm:mt-4 sm:scroll-mt-4 sm:rounded-[28px] sm:p-5 lg:scroll-mt-24">
                    {customer && <CustomerGreeting name={customer.name} business={customer.business} />}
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

                  {/* sm+: inline sections. Phones get the same content as collapsibles in InfoSections. */}
                  <HowWeWorkSection className="glass mt-16 rounded-[28px] p-8 max-sm:hidden lg:mt-20 lg:p-12" />
                  <AboutPlantSection className="mt-16 max-sm:hidden lg:mt-20" />
                  <FaqSection className="max-sm:hidden sm:mt-16 lg:mt-20" />

                  <InfoSections />
                </>
              ) : (
                tab === "profile" ? <ProfileTab /> : <ZonesTab />
              )}

              <SiteFooter
                withContact
                category={category}
                location={location}
                onCategory={(c) => {
                  setTab("home");
                  setCategory(c);
                  scrollToResults();
                }}
                onLocation={(l) => {
                  setLocation(l);
                  setTab("home");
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

/**
 * Hero "Ver productos": slide the catalog up until the search bar sits right under the sticky top
 * nav (the nav's bottom edge + 8px), on every screen size.
 */
function navBottom() {
  return document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
}

function smoothScrollTo(top: number) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
}

/**
 * After a wholesale sign-in: the size filters land right under the search bar, products below.
 * Phones: the search bar is sticky under the top nav, so the filter row stops just below it.
 * Larger screens: search and filters share a row that scrolls normally, so that row goes under the nav.
 */
function scrollToCatalogBelowSearch() {
  const search = document.getElementById("catalog-search");
  const filters = document.getElementById("catalog-filters");
  if (!search || !filters || getComputedStyle(search).position !== "sticky") return scrollToCatalogSearch();
  const below = navBottom() + search.offsetHeight + 8;
  smoothScrollTo(window.scrollY + filters.getBoundingClientRect().top - below);
}

function scrollToCatalogSearch() {
  const search = document.getElementById("catalog-search");
  if (!search) return;
  // On phones the search bar is sticky: once stuck its rect no longer shows where it sits in the
  // flow, so measure from the hero it follows (hero bottom + the bar's own top margin).
  const hero = document.querySelector("section[aria-labelledby=hero-banner-title]");
  const stuck = getComputedStyle(search).position === "sticky" && search.getBoundingClientRect().top <= navBottom() + 1;
  const flowTop =
    stuck && hero
      ? window.scrollY + hero.getBoundingClientRect().bottom + parseFloat(getComputedStyle(search).marginTop)
      : window.scrollY + search.getBoundingClientRect().top;
  smoothScrollTo(flowTop - navBottom() - 8);
}

function scrollToResults() {
  // Wait a frame so a tab switch has rendered the grid first.
  requestAnimationFrame(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("results-title")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  });
}

/** Greeting above the catalog for a signed-in wholesale customer. */
function CustomerGreeting({ name }: { name: string; business?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 px-1 sm:mb-5">
      <p className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[24px]">Hola, {name}.</p>
      <button type="button" onClick={signOutCustomer} className="press min-h-11 shrink-0 text-[13.5px] font-semibold text-[#0F4C81] underline-offset-4 hover:underline">
        Cerrar sesión
      </button>
    </div>
  );
}

/**
 * Perfil, by who is signed in: an admin gets the panel; a wholesale customer their account;
 * nobody, the two separate entrances (Acceso mayorista / Administración).
 */
function ProfileTab() {
  const admin = useSessionUser();
  const customer = useCustomer();
  const button = "press flex h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold";
  return (
    <section aria-labelledby="profile-title" className="glass mt-2 rounded-[22px] p-4 sm:mt-8 sm:rounded-[28px] sm:p-8">
      <h1 id="profile-title" className="t-h1-page">Perfil</h1>
      {admin ? (
        <>
          <p className="mt-1 text-[14.5px] text-muted">Sesión de administración: {admin.name}.</p>
          <Link href="/dashboard" className={`${button} mt-4 max-w-[320px] bg-[#0F4C81] text-white`}>
            Ir al panel <ChevronRight size={18} aria-hidden />
          </Link>
        </>
      ) : customer ? (
        <>
          <p className="mt-1 text-[14.5px] text-muted">
            {customer.name} · {customer.business}
          </p>
          <div className="mt-4 flex max-w-[420px] flex-col gap-2 sm:flex-row">
            <Link href="/#catalog" className={`${button} flex-1 bg-[#0F4C81] text-white`}>
              Ver mi catálogo
            </Link>
            <button type="button" onClick={signOutCustomer} className={`${button} flex-1 bg-[#E6F0FA] text-[#0F4C81]`}>
              Cerrar sesión
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-[14.5px] text-muted">Elegí cómo querés ingresar.</p>
          <div className="mt-4 flex max-w-[420px] flex-col gap-2">
            <button type="button" onClick={openCustomerLogin} className={`${button} bg-[#0F4C81] text-white`}>
              Acceso mayorista
            </button>
            <Link href="/login" className={`${button} bg-[#E6F0FA] text-[#0F4C81]`}>
              Ingreso administración
            </Link>
          </div>
        </>
      )}
      <nav aria-label="Accesos rápidos" className="mt-6 max-w-[560px]">
        <ul className="overflow-hidden rounded-[18px] bg-[#F4F8FC] ring-1 ring-[#DCE7F2]">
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
  { name: "Montevideo", detail: "Toda la ciudad. Entregas de lunes a sábado." },
  { name: "Canelones", detail: "Ciudad de la Costa, Pando, Las Piedras y la Costa de Oro." },
  { name: "Maldonado", detail: "Maldonado, Punta del Este, La Barra y José Ignacio. Refuerzo en temporada." },
  { name: "Rocha", detail: "La Paloma, La Pedrera, Punta del Diablo y Rocha capital." },
];

function ZonesTab() {
  return (
    <section aria-labelledby="zones-title" className="glass mt-2 rounded-[22px] p-4 sm:mt-8 sm:rounded-[28px] sm:p-8">
      <h1 id="zones-title" className="t-h1-page">Zonas de entrega</h1>
      <p className="mt-1 max-w-[520px] text-[14.5px] text-muted">
        Entregas programadas para restaurantes, hoteles y comercios en la costa.
      </p>
      <ul className="mt-4 grid max-w-[1000px] gap-2 sm:mt-6 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        {ZONES.map((z) => (
          <li key={z.name} className="rounded-[18px] bg-[#F4F8FC] p-4 ring-1 ring-[#DCE7F2]">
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
