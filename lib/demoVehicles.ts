"use client";

/**
 * Demo-mode inventory store (no Firebase): persisted in localStorage so edits,
 * publish/unpublish and deletes made in the dashboard also show on the
 * storefront in the same browser.
 */
import { useSyncExternalStore } from "react";
import { SAMPLE_VEHICLES, type Vehicle } from "./inventory";
import { isCountryName } from "./countries";
import { SAMPLE_LOCATIONS } from "./locationsData";

// New key: car-era demo data saved under the old key is ignored.
const KEY = "manantial:demo-products-v2";
const EVENT = "luxora:vehicles";
let cache: { raw: string | null; list: Vehicle[] } = { raw: null, list: SAMPLE_VEHICLES };

export function readDemoVehicles(): Vehicle[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.list;
  let list = SAMPLE_VEHICLES;
  try {
    if (raw) {
      list = (JSON.parse(raw) as (Omit<Vehicle, "createdAt"> & { createdAt: string })[]).map((v) => ({
        ...v,
        published: v.published !== false,
        // Older saved demo data predates country/dealer fields.
        country: isCountryName(v.country) ? v.country : isCountryName(v.location) ? v.location : "Uruguay",
        city: v.city ?? SAMPLE_LOCATIONS.find((l) => l.name === v.location)?.city ?? "",
        dealerId: v.dealerId ?? SAMPLE_LOCATIONS.find((l) => l.name === v.location)?.id ?? "uruguay",
        dealerName: v.dealerName ?? `Manantial ${SAMPLE_LOCATIONS.find((l) => l.name === v.location)?.city ?? v.location}`,
        createdAt: new Date(v.createdAt),
      }));
    }
  } catch {
    list = SAMPLE_VEHICLES;
  }
  cache = { raw, list };
  return list;
}

export function updateDemoVehicles(fn: (list: Vehicle[]) => Vehicle[]) {
  localStorage.setItem(KEY, JSON.stringify(fn(readDemoVehicles())));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Demo inventory; the bundled sample during SSR so markup hydrates cleanly. */
export function useDemoVehicles(): Vehicle[] {
  return useSyncExternalStore(subscribe, readDemoVehicles, () => SAMPLE_VEHICLES);
}
