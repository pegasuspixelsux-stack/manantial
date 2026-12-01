"use client";

import { motion } from "motion/react";
import { Droplets, House, Map, UserRound, type LucideIcon } from "lucide-react";

/** "products" is a link to /productos; the others are homepage panels. */
export type Tab = "home" | "products" | "zones" | "profile";

export const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Inicio", icon: House },
  { id: "products", label: "Productos", icon: Droplets },
  { id: "zones", label: "Zonas", icon: Map },
  { id: "profile", label: "Perfil", icon: UserRound },
];

/** sessionStorage key: a tab chosen on another page, applied when the homepage mounts. */
export const PENDING_TAB_KEY = "luxora:pending-tab";

type Props = {
  /** null on pages outside the homepage tabs (e.g. the catalog). */
  value: Tab | null;
  onChange: (t: Tab) => void;
  /** Desktop: frosted-glass pill with light text, for sitting on the hero-colored header. */
  glass?: boolean;
};

export function FloatingBottomNav({ value, onChange, glass = false }: Props) {
  return (
    <nav
      aria-label="Principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] px-2 pb-[calc(env(safe-area-inset-bottom)+8px)] sm:px-4 sm:pb-[calc(env(safe-area-inset-bottom)+12px)] lg:top-1.5 lg:bottom-auto lg:max-w-[460px] lg:pb-0"
    >
      <ul
        className={`pointer-events-auto flex h-[64px] items-stretch gap-1 rounded-[26px] border border-[#DCE7F2] bg-[rgba(255,255,255,0.94)] p-1.5 shadow-[0_12px_32px_-16px_rgba(11,37,69,0.3)] backdrop-blur-xl lg:h-[58px] ${
          glass
            ? ""
            : ""
        }`}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = id === value;
          return (
            <li key={id} className="flex flex-1">
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={active ? "page" : undefined}
                className={`press relative flex w-full flex-col items-center justify-center gap-[3px] rounded-[20px] transition-colors duration-200 ${
                  active ? "text-[#0F4C81]" : "text-[#4A6583] hover:text-[#0F4C81]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tab-indicator"
                    aria-hidden
                    className="absolute inset-0 rounded-[20px] bg-[#E6F0FA]"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon size={21} strokeWidth={active ? 2.35 : 2} aria-hidden className="relative" />
                <span className="relative text-[10.5px] leading-none font-semibold tracking-[0.005em]">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
