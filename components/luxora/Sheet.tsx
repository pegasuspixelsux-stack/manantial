"use client";

import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

const DRAWER_EASE = [0.32, 0.72, 0, 1] as const;

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Visually hide the title row (still announced to screen readers). */
  hideTitle?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  /** Tailwind max-height class for the panel (default 88dvh). */
  maxHeightClass?: string;
  /** Runs once the close animation has finished and the page scroll lock is released. */
  onExited?: () => void;
};

/**
 * iOS-style bottom sheet, fixed to the viewport and centered horizontally.
 */
export function Sheet(props: SheetProps) {
  return <AnimatePresence onExitComplete={props.onExited}>{props.open && <SheetPanel {...props} />}</AnimatePresence>;
}

function SheetPanel({ onClose, title, hideTitle, children, footer, maxHeightClass = "max-h-[88dvh]" }: SheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  // Focus, scroll lock, Escape and a light focus trap — mounted only while open.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });

    const html = document.documentElement;
    const prevHtml = html.style.overflow;
    html.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      html.style.overflow = prevHtml;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  function onDragEnd(_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    // A quick flick is enough — distance OR velocity dismisses.
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  }

  return (
    <div className="fixed inset-0 z-50">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`absolute inset-x-0 bottom-0 mx-auto flex ${maxHeightClass} max-w-[430px] flex-col rounded-t-[28px] bg-white shadow-[0_-8px_32px_-12px_rgba(0,0,0,0.18)] outline-none sm:max-w-[520px]`}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%", transition: { duration: 0.24, ease: DRAWER_EASE } }}
        transition={{ type: "spring", stiffness: 400, damping: 32 }}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.8 }}
        onDragEnd={onDragEnd}
      >
        {/* Drag region: grabber + title row */}
        <div
          className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
          onPointerDown={(e) => dragControls.start(e)}
        >
          <div className="flex justify-center pt-2 pb-1">
            <span aria-hidden className="h-[5px] w-9 rounded-full bg-black/15" />
          </div>
          <div className={hideTitle ? "sr-only" : "flex items-center justify-between pr-2 pl-5"}>
            <h2 id={titleId} className="text-[18px] font-semibold tracking-[-0.015em] text-ink">
              {title}
            </h2>
            {!hideTitle && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="press grid size-11 place-items-center rounded-full"
              >
                <span className="grid size-[30px] place-items-center rounded-full bg-surface text-muted">
                  <X size={16} strokeWidth={2.5} aria-hidden />
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-5">{children}</div>

        {footer && (
          <div className="shrink-0 border-t border-black/[0.06] px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
            {footer}
          </div>
        )}
        {!footer && <div aria-hidden className="h-[env(safe-area-inset-bottom)] shrink-0" />}
      </motion.div>
    </div>
  );
}
