"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useId, useState } from "react";
import { WATER_TYPES, formatPrice, type PackFilter, type WaterType } from "./data";

export type SortKey = "relevance" | "newest" | "price-asc" | "price-desc" | "liter-asc" | "volume-asc" | "volume-desc";

export type AdvancedQuery = {
  query: string;
  waterType: WaterType | ""; // "" = any
  pack: PackFilter;
  maxPrice: number | null;
  location: string; // "" = the location picked in the header
  featuredOnly: boolean;
  sort: SortKey;
};

export const DEFAULT_ADVANCED: AdvancedQuery = {
  query: "",
  waterType: "",
  pack: "any",
  maxPrice: null,
  location: "",
  featuredOnly: false,
  sort: "relevance",
};

/** Number of refinements beyond the free-text query (drives the badge on the toggle). */
export const advancedCount = (q: AdvancedQuery) =>
  Number(!!q.waterType) + Number(q.pack !== "any") + Number(q.maxPrice !== null) + Number(!!q.location) + Number(q.featuredOnly) + Number(q.sort !== "relevance");

const PRICE_OPTIONS = [50, 75, 100, 150, 200, 300];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "relevance", label: "Relevancia" },
  { value: "newest", label: "Últimos ingresos" },
  { value: "price-asc", label: "Precio: menor a mayor" },
  { value: "price-desc", label: "Precio: mayor a menor" },
  { value: "liter-asc", label: "Menor precio por litro" },
  { value: "volume-asc", label: "Tamaño: menor a mayor" },
  { value: "volume-desc", label: "Tamaño: mayor a menor" },
];

type Props = {
  value: AdvancedQuery;
  onChange: (q: AdvancedQuery) => void;
  locations: string[];
  resultCount: number;
};

/** Catalog search: free-text field always visible; water type/pack/price/location/sort fold away. */
export function AdvancedSearch({ value, onChange, locations, resultCount }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ids = { water: useId(), pack: useId(), price: useId(), loc: useId(), sort: useId() };
  const set = <K extends keyof AdvancedQuery>(k: K, v: AdvancedQuery[K]) => onChange({ ...value, [k]: v });
  const count = advancedCount(value);

  const select =
    "h-12 w-full appearance-none rounded-[14px] bg-white pr-9 pl-3.5 text-[16px] text-ink outline-none focus-visible:shadow-[0_0_0_2px_rgba(0,122,255,0.45)]";
  const label = "flex flex-col gap-1.5 text-[13px] font-semibold text-ink";

  return (
    <section aria-label="Búsqueda avanzada" className="rounded-[22px] bg-surface-2 p-2 sm:p-3">
      <div className="flex items-center gap-2" role="search">
        <div className="relative flex h-12 min-w-0 flex-1 items-center rounded-full bg-white transition-shadow duration-200 focus-within:shadow-[0_0_0_2px_rgba(0,122,255,0.45)]">
          <Search size={18} strokeWidth={2.25} aria-hidden className="pointer-events-none absolute left-4 text-muted" />
          <input
            type="search"
            value={value.query}
            onChange={(e) => set("query", e.target.value)}
            placeholder="Buscá agua, packs, bidones…"
            aria-label="Buscar productos por nombre, tamaño, tipo de agua o SKU"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className={`h-full w-full min-w-0 rounded-full bg-transparent pl-11 text-[16px] tracking-[-0.01em] text-ink outline-none placeholder:text-muted ${value.query ? "pr-11" : "pr-4"}`}
          />
          {value.query && (
            <button
              type="button"
              aria-label="Borrar búsqueda"
              onClick={() => set("query", "")}
              className="absolute right-0 grid size-12 place-items-center"
            >
              <span className="grid size-[18px] place-items-center rounded-full bg-muted-2 text-white">
                <X size={11} strokeWidth={3} aria-hidden />
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="press relative flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-[14.5px] font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
        >
          <SlidersHorizontal size={17} strokeWidth={2.25} aria-hidden />
          <span className="hidden min-[400px]:inline">Búsqueda avanzada</span>
          <span className="min-[400px]:hidden">Filtros</span>
          <ChevronDown size={16} aria-hidden className={`text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          <AnimatePresence initial={false}>
            {count > 0 && (
              <motion.span
                key="count"
                aria-label={`${count} filtros activos`}
                className="absolute -top-1 -right-1 grid size-[18px] place-items-center rounded-full bg-accent text-[10.5px] font-semibold text-white tabular-nums ring-2 ring-surface-2"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              >
                {count}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* grid-rows 0fr→1fr animates to the natural height; `inert` keeps hidden fields out of tab order */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="grid grid-cols-2 gap-x-2 gap-y-3 px-1 pt-4 pb-1 sm:grid-cols-3 sm:gap-x-3 lg:grid-cols-5">
            <Field id={ids.water} label="Tipo de agua" className={label}>
              <select id={ids.water} value={value.waterType} onChange={(e) => set("waterType", e.target.value as WaterType | "")} className={select}>
                <option value="">Todas</option>
                {WATER_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={ids.pack} label="Cantidad" className={label}>
              <select id={ids.pack} value={value.pack} onChange={(e) => set("pack", e.target.value as PackFilter)} className={select}>
                <option value="any">Unidad y packs</option>
                <option value="single">Solo unidad</option>
                <option value="pack">Solo packs</option>
              </select>
            </Field>
            <Field id={ids.price} label="Precio máximo" className={label}>
              <select
                id={ids.price}
                value={value.maxPrice ?? ""}
                onChange={(e) => set("maxPrice", e.target.value ? Number(e.target.value) : null)}
                className={select}
              >
                <option value="">Cualquiera</option>
                {PRICE_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    Hasta {formatPrice(p)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={ids.loc} label="Ubicación" className={label}>
              <select id={ids.loc} value={value.location} onChange={(e) => set("location", e.target.value)} className={select}>
                <option value="">La elegida arriba</option>
                {locations.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={ids.sort} label="Ordenar por" className={`${label} col-span-2 sm:col-span-1`}>
              <select id={ids.sort} value={value.sort} onChange={(e) => set("sort", e.target.value as SortKey)} className={select}>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>

            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:col-span-3 lg:col-span-5">
              <label className="press flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white pr-4 pl-3 text-[14px] font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={value.featuredOnly}
                  onChange={(e) => set("featuredOnly", e.target.checked)}
                  className="size-[18px] accent-accent"
                />
                <Star size={16} aria-hidden fill="#F5A524" className="text-[#F5A524]" />
                Solo destacados
              </label>
              <div className="flex items-center gap-3">
                <p aria-live="polite" className="text-[14px] font-medium text-muted tabular-nums">
                  {resultCount} {resultCount === 1 ? "producto" : "productos"}
                </p>
                {(count > 0 || value.query) && (
                  <button
                    type="button"
                    onClick={() => onChange(DEFAULT_ADVANCED)}
                    className="press h-11 rounded-full px-3 text-[14px] font-semibold text-accent"
                  >
                    Limpiar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({ id, label, className, children }: { id: string; label: string; className: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        {children}
        <ChevronDown size={16} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}
