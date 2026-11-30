"use client";

import { BellRing, Check, MapPin, Sparkles } from "lucide-react";
import { useLocations } from "@/lib/locations";
import type { Car, Location } from "./data";
import { Sheet } from "./Sheet";

/** Sheets opened from the TopHeader (location + notifications), shared by home and catalog. */

export const NOTIFICATIONS = [
  { id: 1, title: "Temporada de verano", body: "Reservá tus entregas de diciembre a marzo para restaurantes y hoteles de la costa.", time: "2 h" },
  { id: 2, title: "Ahora llegamos a Rocha", body: "Sumamos entregas programadas en Rocha, además de Montevideo, Canelones y Maldonado.", time: "1 d" },
];

export function LocationSheet({
  open,
  onClose,
  value,
  onChange,
  cars,
}: {
  open: boolean;
  onClose: () => void;
  value: Location;
  onChange: (l: Location) => void;
  /** Listed cars, for the per-location counts. */
  cars: Car[];
}) {
  const { locations } = useLocations();
  return (
    <Sheet open={open} onClose={onClose} title="Elegí una ubicación">
      <div role="radiogroup" aria-label="Ubicación" className="-mx-2 flex flex-col">
        {locations.map(({ id, name: loc, city }) => {
          const active = loc === value;
          const count = cars.filter((c) => c.location === loc).length;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                onChange(loc);
                onClose();
              }}
              className="flex min-h-14 items-center gap-3 rounded-[14px] px-2 text-left transition-colors duration-150 hover:bg-surface-2"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-ink">
                <MapPin size={17} strokeWidth={2.25} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold tracking-[-0.01em] text-ink">{loc}</span>
                <span className="block text-[13px] text-muted tabular-nums">
                  {city ? `${city} · ` : ""}
                  {count} {count === 1 ? "producto" : "productos"} disponibles
                </span>
              </span>
              {active && <Check size={20} strokeWidth={2.5} aria-hidden className="text-accent" />}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Notificaciones">
      <ul className="flex flex-col gap-2">
        {NOTIFICATIONS.map((n) => (
          <li key={n.id} className="flex gap-3 rounded-[16px] bg-surface-2 p-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-ink">
              {n.id === 1 ? <Sparkles size={17} aria-hidden /> : <BellRing size={17} aria-hidden />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{n.title}</p>
                <p className="text-[12px] text-muted tabular-nums">{n.time}</p>
              </div>
              <p className="mt-0.5 text-[13.5px] leading-snug text-muted">{n.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
