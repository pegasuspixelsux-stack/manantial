"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Calculator, ChevronRight, Droplets, Info, Menu, MessageCircle, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AccountCard } from "./AccountCard";
import { COUNTRIES } from "@/lib/countries";
import { OPEN_SECTION_EVENT } from "@/lib/infoSections";

export const SITE_LINKS: { href: string; label: string; description: string; icon: LucideIcon }[] = [
  { href: "/productos", label: "Productos", description: "Botellas de 600 ml y 1 L, bidones de 6 L y 20 L", icon: Droplets },
  { href: "/calculadora", label: "Calculadora de agua", description: "¿Cuánta agua necesita tu casa?", icon: Calculator },
  { href: "/about", label: "Sobre nosotros", description: "Nuestra agua, el manantial y cómo trabajamos", icon: Info },
  { href: "/contact", label: "Contacto", description: "Pedidos mayoristas, WhatsApp y zonas de entrega", icon: MessageCircle },
];

const noopSubscribe = () => () => {};

const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

/** Top-right burger button + its slide-over navigation drawer. */
export function BurgerMenu({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Portal target only exists on the client; false during SSR + hydration.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`press press-strong grid size-11 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-black/5 ${className}`}
      >
        <Menu size={20} strokeWidth={2.1} aria-hidden />
      </button>
      <MotionConfig reducedMotion="user">
        {/* Portal to <body>: the trigger lives in a sticky header whose backdrop-filter would otherwise
            become the drawer's containing block (clipping it to the header) and trap it under the bottom nav. */}
        {mounted &&
          createPortal(
            <AnimatePresence>{open && <Drawer onClose={() => setOpen(false)} returnFocus={triggerRef} />}</AnimatePresence>,
            document.body,
          )}
      </MotionConfig>
    </>
  );
}

function Drawer({ onClose, returnFocus }: { onClose: () => void; returnFocus: React.RefObject<HTMLButtonElement | null> }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const trigger = returnFocus.current;
    panelRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    const html = document.documentElement;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    // Phone section links are intercepted before the link's own handler runs; close on those too.
    window.addEventListener(OPEN_SECTION_EVENT, onClose);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SECTION_EVENT, onClose);
      html.style.overflow = "";
      trigger?.focus({ preventScroll: true });
    };
  }, [onClose, returnFocus]);

  return (
    <div className="fixed inset-0 z-[60]">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/30 backdrop-blur-[6px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.18 } }}
        transition={{ duration: 0.22 }}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-y-0 right-0 flex w-[min(380px,88vw)] flex-col bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-[-16px_0_40px_-20px_rgba(0,0,0,0.3)]"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%", transition: { duration: 0.22, ease: [0.32, 0.72, 0, 1] } }}
        transition={SPRING}
      >
        <div className="flex h-16 shrink-0 items-center justify-between pr-3 pl-5">
          <p id={titleId} className="text-[19px] font-semibold tracking-[-0.03em]">
            Manantial
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="press press-strong grid size-11 place-items-center rounded-full bg-surface-2 text-ink hover:bg-surface"
          >
            <X size={19} strokeWidth={2.25} aria-hidden />
          </button>
        </div>

        <nav aria-label="Menú del sitio" className="flex-1 overflow-y-auto px-3 pt-2">
          <ul className="flex flex-col gap-1">
            {SITE_LINKS.map(({ href, label, description, icon: Icon }, i) => {
              const active = pathname === href;
              return (
                <motion.li
                  key={href}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...SPRING, delay: 0.04 + i * 0.035 }}
                >
                  <Link
                    href={href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={`press group flex min-h-14 items-center gap-3.5 rounded-[16px] px-3 py-2 transition-colors duration-150 ${
                      active ? "bg-surface" : "hover:bg-surface-2"
                    }`}
                  >
                    <span className={`grid size-10 shrink-0 place-items-center rounded-[12px] ${active ? "bg-ink text-white" : "bg-surface text-ink"}`}>
                      <Icon size={19} strokeWidth={2.1} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] leading-tight font-semibold tracking-[-0.015em] text-ink">{label}</span>
                      <span className="mt-0.5 block truncate text-[13px] text-muted">{description}</span>
                    </span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-muted-2 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </motion.li>
              );
            })}
          </ul>

          {/* Markets: country landing pages */}
          <h2 className="mt-4 px-3 text-[12px] font-semibold tracking-[0.12em] text-muted uppercase">Países</h2>
          <ul className="mt-1 grid grid-cols-2 gap-2 px-1">
            {COUNTRIES.map((c) => (
              <li key={c.code}>
                <Link
                  href={`/${c.code}`}
                  onClick={onClose}
                  aria-current={pathname === `/${c.code}` ? "page" : undefined}
                  className="press flex min-h-12 items-center gap-2 rounded-[14px] bg-surface-2 px-3 text-[15px] font-semibold text-ink hover:bg-surface"
                >
                  <span aria-hidden>{c.flag}</span>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-black/[0.06] p-4" onClick={(e) => (e.target as HTMLElement).closest("a") && onClose()}>
          <AccountCard compact />
        </div>
      </motion.div>
    </div>
  );
}
