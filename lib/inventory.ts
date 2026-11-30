/**
 * Shared sales inventory model — used by the storefront, the product detail
 * page and the dashboard. Every record is a bottled-water product FOR SALE in
 * one market. (Identifiers still say "Vehicle" from the original template.)
 */
import { BRAND, CATALOG, type Category, type Location, type WaterType } from "./catalog";
import type { CountryName } from "./countries";
import { SAMPLE_LOCATIONS, dealerNameOf } from "./locationsData";

/** available = in stock, reserved = low stock, sold = out of stock (hidden from listings). */
export type VehicleStatus = "available" | "reserved" | "sold";

export type Vehicle = {
  id: string;
  brand: string;
  /** Product name, e.g. "Agua mineral sin gas 600 ml" */
  name: string;
  /** Presentation (size family) */
  category: Category;
  waterType: WaterType;
  /** Volume of one container (ml) */
  volumeMl: number;
  /** Containers per sale unit (1 = individual) */
  packSize: number;
  container: string;
  description: string;
  /** US$ per sale unit */
  price: number;
  sku: string;
  /** Sale units on hand */
  stock: number;
  status: VehicleStatus;
  /** false = hidden from the storefront (draft / unpublished) */
  published: boolean;
  /** Highlighted in "Destacados" */
  featured: boolean;
  location: Location;
  /** Market the product is sold in */
  country: CountryName;
  city: string;
  /** Selling point (location id) and its public name */
  dealerId: string;
  dealerName: string;
  images: string[];
  imageFileIds?: string[];
  createdAt: Date;
};

export const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  available: "En stock",
  reserved: "Últimas unidades",
  sold: "Sin stock",
};

export const vehicleTitle = (v: Pick<Vehicle, "name">) => v.name;

/** "{Brand} {Name}" */
export const vehicleFullName = (v: Pick<Vehicle, "brand" | "name">) => `${v.brand} ${v.name}`;

/** "600 ml", "1 L", "6 L", "20 L" */
export function formatVolume(ml: number) {
  if (ml < 1000) return `${ml} ml`;
  const l = ml / 1000;
  return `${l.toLocaleString("es-UY", { maximumFractionDigits: 2 })} L`;
}

/** "Unidad" or "Pack x12" */
export const packLabel = (v: Pick<Vehicle, "packSize">) => (v.packSize > 1 ? `Pack x${v.packSize}` : "Unidad");

/** Total litres in one sale unit. */
export const totalLiters = (v: Pick<Vehicle, "volumeMl" | "packSize">) => (v.volumeMl * v.packSize) / 1000;

/** Descriptive image alt, e.g. "Pack x12 de botellas de agua mineral sin gas Manantial de 600 ml". */
export const vehicleAlt = (v: Pick<Vehicle, "brand" | "waterType" | "volumeMl" | "packSize" | "category">, photo?: number) => {
  const kind = v.category === "Bidón 20 L" || v.volumeMl >= 6000 ? "bidón" : "botella";
  const plural = kind === "bidón" ? "bidones" : "botellas";
  const what = `de agua mineral ${v.waterType.toLowerCase()} ${v.brand} de ${formatVolume(v.volumeMl)}`;
  const base = v.packSize > 1 ? `Pack x${v.packSize} de ${plural} ${what}` : `${kind[0].toUpperCase()}${kind.slice(1)} ${what}`;
  return `${base}${photo && photo > 1 ? ` (foto ${photo})` : ""}`;
};

/** Listed on the storefront: published and in stock. */
export const isListed = (v: Pick<Vehicle, "published" | "status">) => v.published !== false && v.status !== "sold";

/** Fixed reference time so sample data (and SSR) is deterministic. */
export const SAMPLE_NOW = new Date("2026-11-28T18:00:00+05:30");
const HOUR = 3_600_000;

/** Per-market overrides: stock state and a small price difference. */
const MARKETS: { location: string; code: string; priceFactor: number; low: Set<string>; out: Set<string> }[] = [
  { location: "Montevideo", code: "MVD", priceFactor: 1, low: new Set<string>(), out: new Set<string>() },
  { location: "Canelones", code: "CAN", priceFactor: 1, low: new Set<string>(), out: new Set<string>() },
  { location: "Maldonado", code: "MAL", priceFactor: 1, low: new Set<string>(), out: new Set<string>() },
  { location: "Rocha", code: "ROC", priceFactor: 1, low: new Set(["6l-sin-gas"]), out: new Set<string>() },
];

/** Dealer/country fields for a sales point name (sample data). */
function dealerFields(locationName: string) {
  const loc = SAMPLE_LOCATIONS.find((l) => l.name === locationName) ?? SAMPLE_LOCATIONS[0];
  return { country: loc.country, city: loc.city, dealerId: loc.id, dealerName: dealerNameOf(loc) };
}

const skuOf = (p: (typeof CATALOG)[number], code: string) =>
  `MAN-${code}-${p.id.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;

/** Sample inventory: every catalog product, listed in each market. */
export const SAMPLE_VEHICLES: Vehicle[] = MARKETS.flatMap((m, mi) =>
  CATALOG.map((p, i) => {
    const n = mi * CATALOG.length + i;
    const status = m.out.has(p.id) ? "sold" : m.low.has(p.id) ? "reserved" : "available";
    // Smaller formats move more units, so they carry more stock.
    const base = p.volumeMl <= 1500 ? 240 : p.volumeMl <= 6000 ? 120 : 60;
    const stock = status === "sold" ? 0 : status === "reserved" ? 4 + (n % 5) : Math.round(base / p.packSize) + ((n * 37) % 40);
    return {
      id: `${p.id}-${m.code.toLowerCase()}`,
      brand: BRAND,
      name: p.name,
      category: p.category,
      waterType: p.waterType,
      volumeMl: p.volumeMl,
      packSize: p.packSize,
      container: p.container,
      description: p.description,
      price: Math.round(p.price * m.priceFactor),
      sku: skuOf(p, m.code),
      stock,
      status,
      published: true,
      featured: p.featured,
      location: m.location,
      ...dealerFields(m.location),
      images: [p.image],
      createdAt: new Date(SAMPLE_NOW.getTime() - n * 13 * HOUR - 2 * HOUR),
    } satisfies Vehicle;
  }),
);

// ── Formatting ──────────────────────────────────────────────────────────────
/** Uruguayan pesos, e.g. "$U 150" (whole pesos by default). */
export const formatPrice = (n: number, decimals = 0) =>
  `$U ${n.toLocaleString("es-UY", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;

/** Price per litre, e.g. "$U 14,50 / L" — helps compare formats. */
export const formatPricePerLiter = (v: Pick<Vehicle, "price" | "volumeMl" | "packSize">) => `${formatPrice(v.price / totalLiters(v), 2)} / L`;
