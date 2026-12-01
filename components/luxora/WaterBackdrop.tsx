/**
 * Desktop only (lg+): the water photo fixed behind the page. Phones and tablets keep the plain
 * #F4F8FC background. A CSS background (not next/image) so the hidden phone/tablet layer never
 * downloads it; on desktop it is the same file the hero already loaded.
 */
export function WaterBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 hidden bg-[url(/hero/hero-agua.webp)] bg-cover bg-center lg:block"
    />
  );
}
