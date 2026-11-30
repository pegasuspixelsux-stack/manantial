import Image from "next/image";

/**
 * Page-wide backdrop: the hero's water photo, fixed behind the content, unwashed.
 * All text sits on glass panels (globals.css `glass` / `glass-strong`) so it stays legible.
 * Height is 100lvh (large viewport) so the photo also covers the area under iOS Safari's bottom toolbar.
 */
export function WaterBackdrop() {
  return (
    <div aria-hidden className="water-backdrop pointer-events-none fixed inset-x-0 top-0 -z-10 h-[100lvh] overflow-hidden">
      <Image src="/hero/hero-agua.webp" alt="" fill preload sizes="100vw" className="object-cover" />
      {/* Phones: fade the photo with the top nav's exact color (rgb 30 70 110) so the caustics stay quiet behind content. */}
      <div className="absolute inset-0 bg-[rgb(30_70_110/0.55)] sm:hidden" />
    </div>
  );
}
