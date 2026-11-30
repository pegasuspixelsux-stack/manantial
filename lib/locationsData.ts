/** Plain (server-safe) location data + types. Client hooks live in lib/locations.ts. */
import { isCountryName, type CountryName } from "./countries";

export type DealerLocation = {
  id: string;
  /** Display name used across the site, e.g. "Uruguay" */
  name: string;
  country: CountryName;
  city: string;
  address: string;
  phone: string;
  hours: string;
  createdAt: Date;
};

export type LocationInput = Omit<DealerLocation, "id" | "createdAt">;

export const SAMPLE_LOCATIONS: DealerLocation[] = [
  { id: "montevideo", name: "Montevideo", country: "Uruguay", city: "Montevideo", address: "", phone: "", hours: "Lun a sáb, 8:00–20:00", createdAt: new Date("2026-01-10T12:00:00Z") },
  { id: "canelones", name: "Canelones", country: "Uruguay", city: "Canelones", address: "", phone: "", hours: "Lun a sáb, 8:00–20:00", createdAt: new Date("2026-01-11T12:00:00Z") },
  { id: "maldonado", name: "Maldonado", country: "Uruguay", city: "Maldonado", address: "", phone: "", hours: "Lun a sáb, 8:00–20:00", createdAt: new Date("2026-01-12T12:00:00Z") },
  { id: "rocha", name: "Rocha", country: "Uruguay", city: "Rocha", address: "", phone: "", hours: "Lun a sáb, 8:00–20:00", createdAt: new Date("2026-01-13T12:00:00Z") },
];

export const DEFAULT_LOCATION = SAMPLE_LOCATIONS[0].name;

/** Public name for a sales point / distribution centre, e.g. "Manantial Montevideo". */
export const dealerNameOf = (l: Pick<DealerLocation, "city" | "name">) => `Manantial ${l.city || l.name}`;

/** Country for a stored location record (older records may only have a name). */
export const countryOfLocation = (raw: { country?: unknown; name?: unknown }): CountryName =>
  isCountryName(raw.country) ? raw.country : isCountryName(raw.name) ? raw.name : "Uruguay";
