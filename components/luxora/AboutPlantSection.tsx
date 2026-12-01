"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Droplets, FlaskConical, MapPin } from "lucide-react";
import { useId } from "react";

/**
 * Homepage "Quiénes somos": two columns — photo of stacked water jugs (Unsplash, see CREDITS.md)
 * and eyebrow + heading + supporting copy about the plant in the Sierra de las Ánimas.
 */
/** `className` sets the outer spacing/visibility (the phone collapsible renders it bare). */
/** `preloadImage`: set where the photo is the largest element above the fold (/about). */
export function AboutPlantSection({ className = "mt-8 sm:mt-16 lg:mt-20", panel = true, preloadImage = false }: { className?: string; panel?: boolean; preloadImage?: boolean }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={className}>
      <div className={`grid items-center gap-5 sm:gap-8 lg:grid-cols-2 lg:gap-14 ${panel ? "glass rounded-[22px] p-3 pb-6 sm:rounded-[28px] sm:p-4 sm:pb-8 lg:p-5" : ""}`}>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-surface sm:rounded-[28px]">
          <Image
            src="/hero/planta-bidones.webp"
            alt="Bidones de agua apilados listos para su distribución"
            fill
            preload={preloadImage}
            sizes="(max-width: 1023px) 100vw, 640px"
            className="object-cover"
          />
          <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[12.5px] font-semibold text-[#0E2A47] backdrop-blur-md sm:bottom-4 sm:left-4">
            <MapPin size={14} strokeWidth={2.25} aria-hidden className="text-[#0066cc]" />
            Sierra de las Ánimas, Maldonado
          </span>
        </div>

        <div className="px-1 lg:max-w-[540px]">
          <p className="text-[12px] font-bold tracking-[0.16em] text-accent uppercase sm:text-[12.5px]">Quiénes somos</p>
          <h2 id={titleId} className="mt-2 font-display text-[28px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-[36px] lg:text-[42px]">
            Embotellamos en el corazón de la Sierra de las Ánimas
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted sm:mt-4 sm:text-[16.5px]">
            Nuestra planta de embotellado está al pie de la Sierra de las Ánimas, en Maldonado, junto al manantial de donde nace nuestra
            agua. La envasamos en origen, sin tratamientos que alteren su composición, y la llevamos a restaurantes, hoteles y comercios de
            toda la costa.
          </p>
          <ul className="mt-5 grid gap-2.5 text-[14.5px] text-ink sm:mt-6">
            <li className="flex items-start gap-2.5">
              <Droplets size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
              Agua mineral natural, envasada en la fuente
            </li>
            <li className="flex items-start gap-2.5">
              <FlaskConical size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
              Controles de calidad en cada lote
            </li>
          </ul>
          {/* The link only makes sense on the homepage panel, not on /about itself or inside the phone section. */}
          {panel && (
            <Link
              href="/about"
              className="press mt-6 inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-semibold text-white sm:mt-8"
            >
              Conocé más <ArrowRight size={16} strokeWidth={2.5} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
