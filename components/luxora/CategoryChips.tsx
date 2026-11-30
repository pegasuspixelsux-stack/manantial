"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import { CATEGORY_FILTERS, type CategoryFilter } from "./data";

type Props = {
  value: CategoryFilter;
  onChange: (c: CategoryFilter) => void;
};

export function CategoryChips({ value, onChange }: Props) {
  const refs = useRef(new Map<CategoryFilter, HTMLButtonElement>());

  function select(c: CategoryFilter) {
    onChange(c);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    refs.current.get(c)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <motion.div
      layoutScroll
      role="group"
      aria-label="Presentaciones"
      className="no-scrollbar -mx-2 flex gap-5 overflow-x-auto scroll-px-2 px-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
    >
      {CATEGORY_FILTERS.map((c) => {
        const active = c === value;
        return (
          <button
            key={c}
            ref={(el) => {
              if (el) refs.current.set(c, el);
              else refs.current.delete(c);
            }}
            type="button"
            aria-pressed={active}
            onClick={() => select(c)}
            // Plain text links: active is bolder + full ink. 44px tall hit area.
            className="press relative grid h-11 shrink-0 items-center"
          >
            <span
              className={`col-start-1 row-start-1 text-[15px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 ${
                active ? "font-bold text-ink" : "font-medium text-muted hover:text-ink"
              }`}
            >
              {c}
            </span>
            {/* Invisible bold copy reserves the bold width so neighbours don't shift on select. */}
            <span aria-hidden className="invisible col-start-1 row-start-1 text-[15px] font-bold tracking-[-0.01em] whitespace-nowrap">
              {c}
            </span>
          </button>
        );
      })}
    </motion.div>
  );
}
