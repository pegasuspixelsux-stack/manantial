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
      className="no-scrollbar -mx-2 flex gap-2 overflow-x-auto py-1 scroll-px-2 px-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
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
            // Pills: active brand blue / white, inactive pale blue / brand blue. 44px tall hit area.
            className={`press flex h-11 shrink-0 items-center rounded-full px-4 text-[14.5px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 ${
              active ? "bg-[#0F4C81] text-white" : "bg-[#E6F0FA] text-[#0F4C81] hover:bg-[#d8e7f6]"
            }`}
          >
            {c}
          </button>
        );
      })}
    </motion.div>
  );
}
