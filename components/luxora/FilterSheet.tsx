"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Sheet } from "./Sheet";
import { DEFAULT_FILTERS, PRICE_MAX, PRICE_MIN, PRICE_STEP, WATER_TYPES, formatPrice, type Filters, type PackFilter, type WaterType } from "./data";

type Props = {
  open: boolean;
  onClose: () => void;
  value: Filters;
  onApply: (f: Filters) => void;
  /** Live result count for a draft set of filters. */
  countFor: (f: Filters) => number;
};

const WATER_OPTIONS: { label: string; value: WaterType | null }[] = [
  { label: "Todas", value: null },
  ...WATER_TYPES.map((w) => ({ label: w, value: w })),
];

const PACK_OPTIONS: { label: string; value: PackFilter }[] = [
  { label: "Todos", value: "any" },
  { label: "Unidad", value: "single" },
  { label: "Packs", value: "pack" },
];

export function FilterSheet({ open, onClose, value, onApply, countFor }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Filtros">
      {/* Keyed body so each open starts from the applied filters */}
      <FilterBody key={String(open)} value={value} onApply={onApply} countFor={countFor} />
    </Sheet>
  );
}

function FilterBody({ value, onApply, countFor }: Omit<Props, "open" | "onClose">) {
  const [draft, setDraft] = useState<Filters>(value);
  const count = countFor(draft);
  const sliderValue = draft.maxPrice ?? PRICE_MAX;

  return (
    <div className="flex flex-col gap-7 pt-2">
      {/* Precio máximo */}
      <section aria-labelledby="price-label">
        <div className="flex items-baseline justify-between">
          <h3 id="price-label" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
            Precio máximo
          </h3>
          <output htmlFor="max-price" className="text-[15px] font-medium text-muted tabular-nums">
            {draft.maxPrice === null ? "Cualquier precio" : `Hasta ${formatPrice(draft.maxPrice)}`}
          </output>
        </div>
        <input
          id="max-price"
          type="range"
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={PRICE_STEP}
          value={sliderValue}
          aria-labelledby="price-label"
          aria-valuetext={draft.maxPrice === null ? "Cualquier precio" : `Hasta ${draft.maxPrice} pesos uruguayos`}
          onChange={(e) => {
            const n = Number(e.target.value);
            setDraft((d) => ({ ...d, maxPrice: n >= PRICE_MAX ? null : n }));
          }}
          className="mt-3 h-11 w-full cursor-pointer accent-ink"
        />
        <div className="flex justify-between text-[12px] text-muted tabular-nums" aria-hidden>
          <span>{formatPrice(PRICE_MIN)}</span>
          <span>{formatPrice(PRICE_MAX)}+</span>
        </div>
      </section>

      <Segmented
        id="water"
        title="Tipo de agua"
        options={WATER_OPTIONS}
        value={draft.waterType}
        onChange={(waterType) => setDraft((d) => ({ ...d, waterType }))}
      />

      <Segmented
        id="pack"
        title="Cantidad"
        options={PACK_OPTIONS}
        value={draft.pack}
        onChange={(pack) => setDraft((d) => ({ ...d, pack }))}
      />

      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setDraft(DEFAULT_FILTERS)}
          className="press h-12 rounded-[14px] bg-surface px-5 text-[15px] font-semibold text-ink"
        >
          Restablecer
        </button>
        <button
          type="button"
          onClick={() => onApply(draft)}
          disabled={count === 0}
          className="press h-12 flex-1 rounded-[14px] bg-ink text-[15px] font-semibold text-white tabular-nums disabled:bg-[#C7C7CC]"
        >
          {count === 0 ? "Ningún producto coincide" : `Ver ${count} ${count === 1 ? "producto" : "productos"}`}
        </button>
      </div>
    </div>
  );
}

/** Segmented control (radiogroup) with a sliding highlight. */
function Segmented<T extends string | null>({
  id,
  title,
  options,
  value,
  onChange,
}: {
  id: string;
  title: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <section aria-labelledby={`${id}-label`}>
      <h3 id={`${id}-label`} className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
        {title}
      </h3>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="mt-3 grid rounded-[14px] bg-surface p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.label}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.value)}
              className="relative h-11 rounded-[10px] px-1 text-[13.5px] font-semibold text-ink"
            >
              {active && (
                <motion.span
                  layoutId={`${id}-segment`}
                  aria-hidden
                  className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative block truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
