"use client";

import { AnimatePresence, motion } from "motion/react";
import { SearchX } from "lucide-react";
import type { Car } from "./data";
import { VehicleCard } from "./VehicleCard";

type Props = {
  cars: Car[];
  emptyState: {
    hint: string;
    actionLabel: string;
    onAction: () => void;
  };
  /** Phone column count (the layout toggle); tablet/desktop keep their own grid. */
  columns?: 1 | 2;
};

const ITEM_SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

export function VehicleGrid({ cars, emptyState, columns = 2 }: Props) {
  if (cars.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col items-center rounded-[22px] bg-surface-2 px-6 py-10 text-center"
      >
        <span className="grid size-12 place-items-center rounded-full bg-white text-[#0A4C86]">
          <SearchX size={22} strokeWidth={2} aria-hidden />
        </span>
        <p className="mt-4 text-[16px] font-semibold tracking-[-0.015em] text-ink">Ningún producto coincide</p>
        <p className="mt-1 max-w-[240px] text-[14px] leading-snug text-muted">{emptyState.hint}</p>
        <button
          type="button"
          onClick={emptyState.onAction}
          className="press mt-5 h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white"
        >
          {emptyState.actionLabel}
        </button>
      </motion.div>
    );
  }

  return (
    <ul className={`grid ${columns === 1 ? "grid-cols-1 gap-y-4" : "grid-cols-2 gap-y-2"} gap-x-2 sm:gap-x-6 sm:gap-y-7 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-9 xl:grid-cols-4`}>
      <AnimatePresence mode="popLayout" initial={false}>
        {cars.map((car, i) => (
          <motion.li
            key={car.id}
            layout
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15, ease: "easeOut" } }}
            transition={ITEM_SPRING}
            className="min-w-0"
          >
            {/* Only the first row is above the fold on phones: prioritise 2 images (LCP), lazy-load the rest. */}
            <VehicleCard car={car} eager={i < columns} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
