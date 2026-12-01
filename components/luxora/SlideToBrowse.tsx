"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";

const KNOB = 40; // knob diameter from sm up (px); phones use 56 (64px track, matching the bottom nav)
const PAD = 4; // inset of the knob inside the track

/**
 * Slide-to-act control: a pill with a knob that the visitor drags to the right. Reaching the end (or tapping / pressing Enter — the whole control is a button, so it never
 * depends on dragging) calls `onComplete`, then the knob springs back.
 */
type Props = {
  label: string;
  onComplete: () => void;
  className?: string;
  /** Spoken after the label, e.g. "deslizá o tocá para ingresar". */
  hint?: string;
  /** "primary": frosted white track (blurs the photo behind), brand-blue knob. "secondary": pale-blue track, brand-blue knob. */
  variant?: "primary" | "secondary";
};

export function SlideToBrowse({ label, onComplete, className = "", hint = "deslizá o tocá para continuar", variant = "secondary" }: Props) {
  const primary = variant === "primary";
  const trackRef = useRef<HTMLButtonElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const knobSize = () => knobRef.current?.offsetWidth ?? KNOB;
  const x = useMotionValue(0);
  const dragged = useRef(false);
  // The label fades and the knob's trail fills as the knob travels.
  const labelOpacity = useTransform(x, [0, 120], [1, 0]);
  const fillWidth = useTransform(x, (v) => v + (knobRef.current?.offsetWidth ?? KNOB) + PAD * 2);

  const maxX = () => Math.max(0, (trackRef.current?.clientWidth ?? 0) - knobSize() - PAD * 2);
  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function complete() {
    const end = maxX();
    const done = () => {
      onComplete();
      // Return to the start once the page has begun scrolling.
      window.setTimeout(() => animate(x, 0, { type: "spring", stiffness: 400, damping: 34 }), 500);
    };
    if (reduce()) {
      done();
      return;
    }
    animate(x, end, { type: "spring", stiffness: 500, damping: 40 }).then(done);
  }

  return (
    <button
      ref={trackRef}
      type="button"
      aria-label={`${label}: ${hint}`}
      onClick={() => {
        // A drag that ended past the threshold already completed; don't double-fire on release.
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        complete();
      }}
      className={`press relative flex h-16 w-full touch-pan-y sm:h-12 items-center overflow-hidden rounded-full text-[14px] font-semibold tracking-[-0.01em] whitespace-nowrap select-none lg:text-[15px] ${primary ? "bg-white/75 text-[#0F4C81] shadow-[0_8px_22px_-10px_rgba(0,0,0,0.5)] ring-1 ring-white/60 backdrop-blur-md backdrop-saturate-150" : "bg-[#E6F0FA] text-[#0F4C81]"} ${className}`}
    >
      {/* Trail behind the knob */}
      <motion.span aria-hidden style={{ width: fillWidth }} className={`absolute inset-y-0 left-0 rounded-full ${primary ? "bg-[#0F4C81]/15" : "bg-[#0F4C81]/12"}`} />
      <motion.span aria-hidden style={{ opacity: labelOpacity }} className="pointer-events-none relative w-full pl-12 text-center sm:pl-8">
        {label}
      </motion.span>
      <motion.span
        aria-hidden
        drag="x"
        dragConstraints={trackRef}
        dragElastic={0}
        dragMomentum={false}
        ref={knobRef}
        style={{ x, left: PAD }}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={() => {
          if (x.get() >= maxX() * 0.75) complete();
          else animate(x, 0, { type: "spring", stiffness: 500, damping: 36 });
          // The click that follows pointerup is swallowed by the onClick guard above.
        }}
        className={`absolute top-1/2 grid size-14 -translate-y-1/2 cursor-grab place-items-center rounded-full sm:size-10 shadow-[0_4px_12px_-4px_rgba(11,37,69,0.5)] active:cursor-grabbing bg-[#0F4C81] text-white`}
      >
        <ArrowRight size={18} strokeWidth={2.5} />
      </motion.span>
    </button>
  );
}
