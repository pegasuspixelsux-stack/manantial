import { vehicleTitle, type Vehicle } from "@/lib/inventory";

export { CATEGORIES, CATALOG, WATER_TYPES, type Category, type Location, type CatalogProduct, type WaterType } from "@/lib/catalog";
import { CATEGORIES, type Category, type WaterType } from "@/lib/catalog";

export const ALL_CARS = "Todos" as const;
export type CategoryFilter = Category | typeof ALL_CARS;
export const CATEGORY_FILTERS: CategoryFilter[] = [ALL_CARS, ...CATEGORIES];

/** How many products the homepage grid shows before "Show all". */
export const HOME_LIMIT = 12;

/** Storefront card/listing type: a product for sale. */
export type Car = Vehicle;

export function inCategory(car: Car, filter: CategoryFilter) {
  return filter === ALL_CARS || car.category === filter;
}

/** Products in presentation order (600 ml → 20 L); singles before packs. */
export function mixByCategory(cars: Car[]): Car[] {
  return [...cars].sort(
    (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.volumeMl - b.volumeMl || a.packSize - b.packSize,
  );
}

// Sale-price filter range (US$ per sale unit)
export const PRICE_MIN = 40;
export const PRICE_MAX = 300;
export const PRICE_STEP = 10;

export type PackFilter = "any" | "single" | "pack";

export type Filters = {
  /** null = no limit */
  maxPrice: number | null;
  /** null = any */
  waterType: WaterType | null;
  pack: PackFilter;
};

export const DEFAULT_FILTERS: Filters = { maxPrice: null, waterType: null, pack: "any" };

export function activeFilterCount(f: Filters) {
  return Number(f.maxPrice !== null) + Number(f.waterType !== null) + Number(f.pack !== "any");
}

export function matchesQuery(car: Car, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [vehicleTitle(car), car.brand, car.waterType, car.category, car.container, car.location, car.sku].some((s) => s.toLowerCase().includes(q));
}

export function matchesPack(car: Car, pack: PackFilter) {
  return pack === "any" || (pack === "pack" ? car.packSize > 1 : car.packSize === 1);
}

export function matchesFilters(car: Car, f: Filters) {
  if (f.maxPrice !== null && car.price > f.maxPrice) return false;
  if (f.waterType !== null && car.waterType !== f.waterType) return false;
  if (!matchesPack(car, f.pack)) return false;
  return true;
}

export { formatPrice, formatPricePerLiter, formatVolume, packLabel, vehicleTitle } from "@/lib/inventory";
