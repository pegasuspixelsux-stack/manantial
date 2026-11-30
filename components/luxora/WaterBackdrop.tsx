import Image from "next/image";

/**
 * Page-wide backdrop: the hero's water photo, fixed behind the content, unwashed.
 * All text sits on glass panels (globals.css `glass` / `glass-strong`) so it stays legible.
 */
export function WaterBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <Image src="/hero/hero-agua.webp" alt="" fill preload sizes="100vw" className="object-cover" />
    </div>
  );
}
