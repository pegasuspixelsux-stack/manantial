"use client";

import { AnimatePresence, motion } from "motion/react";
import { Grid2x2, Search, SlidersHorizontal, Square, X } from "lucide-react";
import { useRef } from "react";

type Props = {
  query: string;
  onQueryChange: (q: string) => void;
  activeFilters: number;
  onFilterClick: () => void;
  /** Phone-only results layout toggle (1 or 2 columns); hidden when omitted. */
  columns?: 1 | 2;
  onColumnsChange?: (c: 1 | 2) => void;
};

export function SearchFilterBar({ query, onQueryChange, activeFilters, onFilterClick, columns, onColumnsChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center gap-2" role="search">
      <div className="relative flex h-12 min-w-0 flex-1 items-center rounded-full bg-white/15 ring-1 ring-white/30 transition-shadow duration-200 focus-within:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]">
        <Search size={18} strokeWidth={2.25} aria-hidden className="pointer-events-none absolute left-4 text-muted" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && query) {
              e.preventDefault();
              onQueryChange("");
            }
          }}
          placeholder="Buscá productos..."
          aria-label="Buscar productos por nombre o presentación"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          // 16px keeps iOS Safari from zooming on focus.
          className={`h-full w-full min-w-0 rounded-full bg-transparent pl-11 ${query ? "pr-[88px]" : "pr-14"} text-[16px] tracking-[-0.01em] text-ink outline-none placeholder:text-muted focus-visible:outline-none`}
        />
        <AnimatePresence initial={false}>
          {query && (
            <motion.button
              key="clear"
              type="button"
              aria-label="Borrar búsqueda"
              onClick={() => {
                onQueryChange("");
                inputRef.current?.focus();
              }}
              className="absolute right-10 grid size-12 place-items-center"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.1 } }}
              transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
            >
              <span className="grid size-[18px] place-items-center rounded-full bg-muted-2 text-white">
                <X size={11} strokeWidth={3} aria-hidden />
              </span>
            </motion.button>
          )}
        </AnimatePresence>
        {/* Filters: a circle inside the field's right end (48px hit area, 40px visual) */}
        <button
          type="button"
          onClick={onFilterClick}
          aria-haspopup="dialog"
          aria-label={activeFilters > 0 ? `Filtros, ${activeFilters} activos` : "Filtros"}
          className="press absolute right-0 grid size-12 place-items-center rounded-full"
        >
          <span className="relative grid size-10 place-items-center rounded-full bg-surface-2 text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.04]">
            <SlidersHorizontal size={17} strokeWidth={2.25} aria-hidden />
            <AnimatePresence initial={false}>
              {activeFilters > 0 && (
                <motion.span
                  key="count"
                  aria-hidden
                  className="absolute -top-1 -right-1 grid size-[18px] place-items-center rounded-full bg-accent text-[10.5px] font-semibold tabular-nums text-white ring-2 ring-surface"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                >
                  {activeFilters}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </button>
      </div>

      {columns && onColumnsChange && (
        <div role="radiogroup" aria-label="Vista de resultados" className="flex h-12 shrink-0 items-center gap-0.5 rounded-full bg-white/15 p-0.5 ring-1 ring-white/30 sm:hidden">
          {([
            [1, "1 columna", Square],
            [2, "2 columnas", Grid2x2],
          ] as const).map(([n, label, Icon]) => {
            const active = columns === n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={label}
                onClick={() => onColumnsChange(n)}
                className={`press grid size-11 place-items-center rounded-full transition-colors duration-200 ${
                  active ? "bg-white text-[#0A4C86] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-muted"
                }`}
              >
                <Icon size={17} strokeWidth={2.25} aria-hidden />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
