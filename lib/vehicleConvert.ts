import { Timestamp, type DocumentData } from "firebase/firestore";
import type { Vehicle } from "./inventory";
import { isCountryName } from "./countries";
import { slugify } from "./countries";
import { BRAND, CATEGORIES, type WaterType } from "./catalog";

const SITE_NAME = "Manantial";

/** Firestore → typed helpers shared by server (SSR/sitemap) and client code. */
export function toDate(v: unknown): Date {
  if (v instanceof Timestamp) return v.toDate();
  if (v instanceof Date) return v;
  return new Date(typeof v === "string" || typeof v === "number" ? v : Date.now());
}

export const str = (v: unknown) => (typeof v === "string" ? v : "");
export const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);

const WATER: WaterType[] = ["Sin gas", "Con gas", "Baja en sodio"];

export function toVehicle(id: string, d: DocumentData): Vehicle {
  return {
    id,
    brand: str(d.brand) || BRAND,
    name: str(d.name),
    category: (CATEGORIES as readonly string[]).includes(d.category) ? d.category : "600 ml",
    waterType: WATER.includes(d.waterType) ? d.waterType : "Sin gas",
    volumeMl: num(d.volumeMl),
    packSize: Math.max(1, num(d.packSize)),
    container: str(d.container),
    description: str(d.description),
    price: num(d.price),
    sku: str(d.sku),
    stock: num(d.stock),
    status: d.status === "sold" ? "sold" : d.status === "reserved" ? "reserved" : "available",
    published: d.published !== false,
    featured: Boolean(d.featured),
    location: typeof d.location === "string" && d.location ? d.location : "Uruguay",
    // Older documents only have `location` (which was the country name).
    country: isCountryName(d.country) ? d.country : isCountryName(d.location) ? d.location : "Uruguay",
    city: str(d.city),
    dealerId: str(d.dealerId) || slugify(str(d.location) || "uruguay"),
    dealerName: str(d.dealerName) || `${SITE_NAME} ${str(d.city) || str(d.location) || "Uruguay"}`,
    images: Array.isArray(d.images) ? d.images.filter((x: unknown) => typeof x === "string") : [],
    imageFileIds: Array.isArray(d.imageFileIds) ? d.imageFileIds : [],
    createdAt: toDate(d.createdAt),
  };
}
