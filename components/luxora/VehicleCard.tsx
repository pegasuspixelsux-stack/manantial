"use client";

import Image from "next/image";
import Link from "next/link";
import { Droplets, Star } from "lucide-react";
import { ikUrl } from "@/lib/imagekit";
import { formatPrice, formatPricePerLiter, formatVolume, packLabel, vehicleTitle, type Car } from "./data";
import { vehicleAlt } from "@/lib/inventory";
import { isCutoutImage } from "@/lib/catalog";

type Props = {
  car: Car;
  eager?: boolean;
};

export function VehicleCard({ car, eager }: Props) {
  const title = vehicleTitle(car);
  const src = car.images[0] ?? "";
  const remote = !src.startsWith("/");
  // Descriptive alt, e.g. "Pack x12 de botellas de agua mineral sin gas Manantial de 600 ml".
  const alt = vehicleAlt(car);
  const label = `${title}. ${formatPrice(car.price)} (${formatPricePerLiter(car)}). ${car.waterType}${
    car.featured ? ". Destacado" : ""
  }${car.status === "reserved" ? ". Últimas unidades" : ""}`;

  return (
    <Link
      href={`/productos/${car.id}`}
      aria-label={label}
      className="press group block w-full rounded-[18px] text-left focus-visible:outline-offset-4"
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[18px] bg-[#EAF4FB]">
        {remote ? (
          // ImageKit delivery with f-auto/q-auto and a fixed crop box
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ikUrl(src, { w: 640, h: 480, fo: "auto" })}
            alt={alt}
            width={640}
            height={480}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            className="absolute inset-0 size-full object-contain transition-transform duration-300 ease-out-strong group-hover:scale-[1.03]"
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 340px"
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            className={`object-contain transition-transform duration-300 ease-out-strong group-hover:scale-[1.03] ${
              isCutoutImage(src) ? "px-[10%] py-[7%] drop-shadow-[0_10px_14px_rgba(10,60,110,0.18)]" : ""
            }`}
          />
        )}
        <span aria-hidden className="absolute inset-0 rounded-[18px] ring-1 ring-black/[0.05] ring-inset" />

        {car.status === "reserved" ? (
          <span aria-hidden className="absolute top-2 left-2 rounded-full bg-[#D98C0F] px-2 py-[5px] text-[11px] leading-none font-semibold text-white">
            Últimas unidades
          </span>
        ) : (
          car.featured && (
            <span aria-hidden className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-white/90 backdrop-blur-md">
              <Star size={15} fill="#F5A524" stroke="#F5A524" strokeWidth={2} />
            </span>
          )
        )}

        <span
          aria-hidden
          className="absolute top-2 right-2 rounded-full bg-[rgba(20,20,20,0.72)] px-2 py-[5px] text-[11px] leading-none font-semibold whitespace-nowrap text-white tabular-nums backdrop-blur-md"
        >
          {formatPrice(car.price)}
        </span>

        <span
          aria-hidden
          className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-[5px] text-[11px] leading-none font-semibold whitespace-nowrap text-ink tabular-nums backdrop-blur-md"
        >
          {packLabel(car)} · {formatVolume(car.volumeMl)}
        </span>
      </span>

      <span className="block px-0.5 pt-2 sm:pt-2.5 sm:pb-1">
        <h3 className="t-h3 line-clamp-2">{title}</h3>
        <span className="mt-1 flex items-center gap-1 text-[12.5px] leading-tight text-muted sm:text-[13.5px]">
          <Droplets size={12} strokeWidth={2.25} className="shrink-0 text-accent" />
          <span className="truncate tabular-nums">
            {car.waterType} · {formatPricePerLiter(car)}
          </span>
        </span>
      </span>
    </Link>
  );
}
