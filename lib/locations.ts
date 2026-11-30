"use client";

/**
 * Dealership locations (showrooms). Managed from /dashboard/locations and
 * listed in the storefront's top-left location picker.
 *
 * Storage: Firestore `locations` when Firebase is configured, otherwise this
 * browser's localStorage (so dashboard edits show up on the storefront in demo mode).
 */
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, Timestamp, updateDoc } from "firebase/firestore";
import { useEffect, useState, useSyncExternalStore } from "react";
import { firestore, isFirebaseConfigured } from "./firebase";

export { SAMPLE_LOCATIONS, DEFAULT_LOCATION, type DealerLocation, type LocationInput } from "./locationsData";
import { SAMPLE_LOCATIONS, countryOfLocation, type DealerLocation, type LocationInput } from "./locationsData";

// ── Demo store (localStorage) ───────────────────────────────────────────────
const KEY = "manantial:demo-locations-v2";
const EVENT = "luxora:locations";
let cache: { raw: string | null; list: DealerLocation[] } = { raw: null, list: SAMPLE_LOCATIONS };

function readLocal(): DealerLocation[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.list;
  let list = SAMPLE_LOCATIONS;
  try {
    if (raw) list = (JSON.parse(raw) as (Omit<DealerLocation, "createdAt"> & { createdAt: string })[]).map((l) => ({ ...l, country: countryOfLocation(l), createdAt: new Date(l.createdAt) }));
  } catch {
    list = SAMPLE_LOCATIONS;
  }
  cache = { raw, list };
  return list;
}

function writeLocal(list: DealerLocation[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}

function subscribeLocal(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// ── Hook ────────────────────────────────────────────────────────────────────
export function useLocations(): { locations: DealerLocation[]; loading: boolean; error: string | null } {
  const local = useSyncExternalStore(subscribeLocal, readLocal, () => SAMPLE_LOCATIONS);
  const [live, setLive] = useState<DealerLocation[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onSnapshot(
      query(collection(firestore(), "locations"), orderBy("createdAt", "asc")),
      (snap) =>
        setLive(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              name: String(x.name ?? ""),
              country: countryOfLocation(x),
              city: String(x.city ?? ""),
              address: String(x.address ?? ""),
              phone: String(x.phone ?? ""),
              hours: String(x.hours ?? ""),
              createdAt: x.createdAt instanceof Timestamp ? x.createdAt.toDate() : new Date(),
            };
          }),
        ),
      (e) => setError(e.message),
    );
  }, []);

  if (!isFirebaseConfigured) return { locations: local, loading: false, error: null };
  if (error) return { locations: SAMPLE_LOCATIONS, loading: false, error };
  // An empty live collection falls back to the starter locations so the storefront is never empty.
  return { locations: live && live.length ? live : SAMPLE_LOCATIONS, loading: live === null, error: null };
}

// ── Mutations ───────────────────────────────────────────────────────────────
function clean(input: LocationInput): LocationInput {
  return {
    name: input.name.trim(),
    country: input.country,
    city: input.city.trim(),
    address: input.address.trim(),
    phone: input.phone.trim(),
    hours: input.hours.trim(),
  };
}

export async function addLocation(input: LocationInput, existing: DealerLocation[]) {
  const data = clean(input);
  if (!data.name) throw new Error("Ingresá un nombre para la ubicación.");
  if (existing.some((l) => l.name.toLowerCase() === data.name.toLowerCase())) throw new Error("Ya existe una ubicación con ese nombre.");
  if (isFirebaseConfigured) {
    await addDoc(collection(firestore(), "locations"), { ...data, createdAt: serverTimestamp() });
    return;
  }
  writeLocal([...readLocal(), { ...data, id: `loc-${Date.now()}`, createdAt: new Date() }]);
}

export async function updateLocation(id: string, input: LocationInput, existing: DealerLocation[]) {
  const data = clean(input);
  if (!data.name) throw new Error("Ingresá un nombre para la ubicación.");
  if (existing.some((l) => l.id !== id && l.name.toLowerCase() === data.name.toLowerCase())) throw new Error("Ya existe una ubicación con ese nombre.");
  if (isFirebaseConfigured) {
    await updateDoc(doc(firestore(), "locations", id), data);
    return;
  }
  writeLocal(readLocal().map((l) => (l.id === id ? { ...l, ...data } : l)));
}

export async function removeLocation(id: string) {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(firestore(), "locations", id));
    return;
  }
  writeLocal(readLocal().filter((l) => l.id !== id));
}
