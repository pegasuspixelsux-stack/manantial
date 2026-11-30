"use client";

import Image from "next/image";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import { ArrowLeft, ChevronLeft, ChevronRight, Droplets, MessageCircle, Recycle, Star, Truck } from "lucide-react";
import { useRef, useState } from "react";
import { ikUrl } from "@/lib/imagekit";
import { isCutoutImage } from "@/lib/catalog";
import { formatPrice, formatPricePerLiter, formatVolume, isListed, packLabel, totalLiters, vehicleAlt, vehicleTitle, VEHICLE_STATUS_LABEL, type Vehicle } from "@/lib/inventory";
import { countryPath, makePath } from "@/lib/countries";
import { useInventory } from "@/lib/useInventory";
import { ScheduleVisitSheet, type VisitMode } from "./ScheduleVisitSheet";
import { VehicleCard } from "./VehicleCard";
import { Breadcrumb } from "./PageShell";
import { WaterBackdrop } from "./WaterBackdrop";
import { BurgerMenu } from "./MenuDrawer";
import { FloatingBottomNav, PENDING_TAB_KEY } from "./FloatingBottomNav";
import { useRouter } from "next/navigation";

const WHATSAPP = process.env.NEXT_PUBLIC_DEALER_WHATSAPP?.replace(/\D/g, "") ?? "";

export function CarDetail({ id, initialVehicles }: { id: string; initialVehicles?: Vehicle[] }) {
  const { vehicles, loading } = useInventory(initialVehicles);
  const [mode, setMode] = useState<VisitMode | null>(null);
  // Unpublished products behave as unlisted on the storefront.
  const car = vehicles.find((v) => v.id === id && v.published !== false);

  if (loading) return <CarDetailSkeleton />;
  if (!car) {
    return (
      <Shell>
        <div className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
          <h1 className="t-h1-detail">Este producto ya no está publicado</h1>
          <p className="mt-1 text-[14.5px] text-muted">Puede que lo hayamos discontinuado. Mirá el resto de nuestros productos.</p>
          <Link href="/#catalog" className="press mt-5 flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white">
            Ver catálogo
          </Link>
        </div>
      </Shell>
    );
  }

  const sold = car.status === "sold";
  const similar = similarTo(car, vehicles);

  return (
    <MotionConfig reducedMotion="user">
      <Shell bar={
      <>
        {/* Sticky price + order bar (all sizes). Rendered outside the glass panel: backdrop-filter would trap position:fixed. */}
        <div className="[--color-ink:#fff] [--color-muted:rgba(255,255,255,0.82)] [--color-accent:#a8dcff] fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+80px)] z-30 mx-auto max-w-[414px] rounded-[22px] border border-white/40 bg-[rgba(30,70,110,0.55)] p-2 pl-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_32px_-18px_rgba(5,25,50,0.5)] backdrop-blur-xl backdrop-saturate-[1.6] sm:bottom-[calc(env(safe-area-inset-bottom)+84px)] sm:max-w-[430px] lg:inset-x-0 lg:bottom-0 lg:max-w-none lg:rounded-none lg:border-x-0 lg:border-b-0 lg:px-8 lg:py-3">
          <div className="mx-auto flex max-w-[1440px] items-center gap-4 lg:justify-between">
            <p className="shrink-0">
              <span className="block text-[20px] leading-none font-bold tracking-[-0.02em] tabular-nums">{formatPrice(car.price)}</span>
              <span className="mt-1 block text-[12px] text-muted">{VEHICLE_STATUS_LABEL[car.status]}</span>
            </p>
            <button
              type="button"
              onClick={() => setMode(sold ? "similar" : "visit")}
              className="press h-[52px] flex-1 rounded-[16px] bg-white text-[16px] font-semibold text-[#0A4C86] disabled:bg-[#C7C7CC] lg:max-w-[380px] lg:flex-none lg:px-10"
            >
              {sold ? "Avisarme cuando haya stock" : "Pedir con entrega"}
            </button>
          </div>
        </div>

      </>
    }>
        <Breadcrumb
          items={[
            { name: "Inicio", href: "/" },
            { name: car.country, href: countryPath(car.country) },
            { name: car.category, href: makePath(car.country, car.category) },
            { name: vehicleTitle(car) },
          ]}
        />

        {/* Out of stock: no dead end — explain and offer alternatives */}
        {sold && <SoldNotice car={car} similar={similar} onSimilarVisit={() => setMode("similar")} />}

        {/*
          One sale header (single <h1>): below the gallery on phones/tablets,
          moved into the sticky sidebar card on desktop via CSS grid placement.
        */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-10">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <Gallery car={car} />
          </div>

          <div className="mt-2 sm:mt-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
            <div className="lg:sticky lg:top-24 lg:rounded-[24px] lg:bg-white/10 lg:ring-1 lg:ring-white/25 lg:p-6 lg:shadow-[0_10px_30px_-18px_rgba(0,0,0,0.25)]">
              <SaleHeader car={car} />
              <div className="mt-6 hidden flex-col gap-2.5 lg:flex">
                <Actions car={car} sold={sold} onOpen={setMode} secondaryOnly />
              </div>
              <ul className="mt-6 hidden flex-col gap-2.5 border-t border-black/[0.06] pt-5 text-[13.5px] text-muted lg:flex">
                <li className="flex items-center gap-2"><Truck size={16} aria-hidden className="text-accent" /> Venta mayorista con entrega a negocios, lunes a sábado</li>
                <li className="flex items-center gap-2"><Droplets size={16} aria-hidden className="text-accent" /> Agua mineral natural, envasada en origen</li>
                <li className="flex items-center gap-2"><Recycle size={16} aria-hidden className="text-accent" /> {car.category === "Bidón 20 L" ? "Envase retornable: lo retiramos en la próxima entrega" : "Envase 100% reciclable"}</li>
              </ul>
            </div>
          </div>

          <div className="min-w-0 lg:col-start-1 lg:row-start-2">
            <Specs car={car} />

            <section aria-labelledby="about-title" className="mt-4 sm:mt-8">
              <h2 id="about-title" className="t-h2">Sobre este producto</h2>
              <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-muted">{car.description}</p>
              <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-muted">
                {packLabel(car)} de {formatVolume(car.volumeMl)}: {totalLiters(car).toLocaleString("es-UY")} litros en total, a{" "}
                {formatPricePerLiter(car)}. Coordinamos la entrega en {car.city || car.location} el día y horario que elijas.
              </p>
            </section>

            {similar.length > 0 && (
              <section aria-labelledby="similar-title" className="mt-4 sm:mt-10">
                <h2 id="similar-title" className="t-h2">También te puede interesar</h2>
                <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-2 sm:mt-4 sm:gap-x-6 sm:gap-y-5 lg:gap-x-8">
                  {similar.map((v) => (
                    <li key={v.id} className="min-w-0">
                      <VehicleCard car={v} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        <ScheduleVisitSheet car={car} mode={mode} onClose={() => setMode(null)} />
      </Shell>
    </MotionConfig>
  );
}

function Shell({ children, bar }: { children: React.ReactNode; bar?: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className="min-h-dvh">
      <WaterBackdrop />
      <header className="[--color-ink:#fff] [--color-muted:rgba(255,255,255,0.82)] [--color-accent:#a8dcff] sticky top-0 z-40 bg-[rgba(30,70,110,0.45)] backdrop-blur-xl backdrop-saturate-[1.6] shadow-[inset_0_-1px_0_rgba(255,255,255,0.3)] text-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-2 sm:px-6 lg:px-8">
          <Link href="/#catalog" className="press -ml-1 flex h-11 items-center gap-1.5 rounded-full px-3 text-[14.5px] font-medium hover:bg-surface">
            <ArrowLeft size={18} aria-hidden /> Productos
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/" aria-label="Manantial, inicio" className="hidden h-11 items-center px-2 font-display text-[19px] font-semibold tracking-[-0.03em] sm:flex">Manantial</Link>
            <BurgerMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+176px)] sm:px-6 sm:pt-6 lg:px-8 lg:pb-32">
        <div className="glass rounded-[22px] p-3 sm:rounded-[28px] sm:p-6 lg:p-8">{children}</div>
      </main>
      {bar}
      <FloatingBottomNav
        value="products"
        onChange={(t) => {
          if (t === "products") return router.push("/#catalog");
          if (t !== "home") sessionStorage.setItem(PENDING_TAB_KEY, t);
          router.push("/");
        }}
      />
    </div>
  );
}

function SaleHeader({ car }: { car: Vehicle }) {
  const tone =
    // Light tones: the detail sits on dark-tinted glass.
    car.status === "available" ? "bg-[#a8dcff]/20 text-[#d6efff]" : car.status === "reserved" ? "bg-[#ffd27a]/20 text-[#ffe6b0]" : "bg-[#86efac]/20 text-[#c9f8d8]";
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold ${tone}`}>
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          {VEHICLE_STATUS_LABEL[car.status]}
        </span>
        {car.featured && (
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#ffd27a]/20 pr-2.5 pl-1.5 text-[12px] font-semibold text-[#ffe6b0]">
            <Star size={14} fill="#F5A524" stroke="#F5A524" aria-hidden /> Destacado
          </span>
        )}
        <span className="inline-flex h-6 items-center rounded-full bg-surface px-2.5 text-[12px] font-semibold text-ink">{car.waterType}</span>
      </div>
      {/* h1 = product name, brand above */}
      <h1 className="t-h1-detail mt-2 sm:mt-3">
        <span className="block text-[13.5px] font-medium tracking-normal text-muted">{car.brand}</span>
        <span className="sr-only"> </span>
        {car.name}
      </h1>
      <p className="mt-2 text-[30px] leading-none font-bold sm:mt-3 tracking-[-0.02em] tabular-nums">{formatPrice(car.price)}</p>
      <p className="mt-1.5 text-[13px] text-muted tabular-nums">
        {packLabel(car)} · {formatPricePerLiter(car)} · + IVA
      </p>
    </div>
  );
}

/** `secondaryOnly`: skip the primary order button (shown in the sticky bottom bar). */
function Actions({ car, sold, onOpen, secondaryOnly = false }: { car: Vehicle; sold: boolean; onOpen: (m: VisitMode) => void; secondaryOnly?: boolean }) {
  const waText = encodeURIComponent(`Hola, quiero pedir ${vehicleTitle(car)} (${car.sku}).`);
  return (
    <>
      {!secondaryOnly && (
        <button
          type="button"
          onClick={() => onOpen(sold ? "similar" : "visit")}
          className="press h-[52px] rounded-[16px] bg-ink text-[16px] font-semibold text-white disabled:bg-[#C7C7CC]"
        >
          {sold ? "Avisarme cuando haya stock" : "Pedir con entrega"}
        </button>
      )}
      {!sold && (
        <button type="button" onClick={() => onOpen("inquiry")} className="press h-12 rounded-[16px] bg-surface text-[15px] font-semibold text-ink">
          Consultar precio por cantidad
        </button>
      )}
      {!sold && WHATSAPP && (
        <a
          href={`https://wa.me/${WHATSAPP}?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="press flex h-12 items-center justify-center gap-2 rounded-[16px] text-[15px] font-semibold text-[#128C7E] hover:bg-[#25D366]/10"
        >
          <MessageCircle size={18} aria-hidden /> Escribinos por WhatsApp
        </a>
      )}
    </>
  );
}

function Specs({ car }: { car: Vehicle }) {
  const rows: [string, string][] = [
    ["Presentación", car.category],
    ["Volumen por envase", formatVolume(car.volumeMl)],
    ["Cantidad", packLabel(car)],
    ["Total", `${totalLiters(car).toLocaleString("es-UY")} L`],
    ["Tipo de agua", car.waterType],
    ["Envase", car.container],
    ["Precio por litro", formatPricePerLiter(car)],
    ["Stock", car.status === "sold" ? "Sin stock" : `${car.stock} ${car.stock === 1 ? "unidad" : "unidades"}`],
    ["SKU", car.sku],
  ];
  return (
    <section aria-labelledby="specs-title" className="mt-4 sm:mt-8">
      <h2 id="specs-title" className="t-h2">Ficha del producto</h2>
      <dl className="mt-2 grid grid-cols-2 sm:mt-3 overflow-hidden rounded-[18px] border border-black/[0.06] sm:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="-mt-px -ml-px border-t border-l border-black/[0.06] px-4 py-3">
            <dt className="text-[12px] font-medium text-muted">{label}</dt>
            <dd className={`mt-0.5 truncate text-[14.5px] font-semibold tabular-nums ${label === "SKU" ? "font-mono text-[12.5px] tracking-tight" : ""}`} title={value}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Gallery({ car }: { car: Vehicle }) {
  const images = car.images.length ? car.images : [""];
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function go(i: number) {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <section aria-label="Fotos" aria-roledescription="carrusel">
      <div className="relative overflow-hidden rounded-[22px] bg-[#EAF4FB]">
        <div
          ref={scroller}
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="no-scrollbar flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto sm:aspect-[16/10]"
        >
          {images.map((src, i) => (
            <div key={`${src}-${i}`} className="relative h-full w-full shrink-0 snap-center" aria-roledescription="diapositiva" aria-label={`${i + 1} de ${images.length}`}>
              {src.startsWith("/") ? (
                <Image src={src} alt={vehicleAlt(car, i + 1)} fill preload={i === 0} sizes="(max-width: 1023px) 100vw, 780px" className={isCutoutImage(src) ? "object-contain py-[6%] drop-shadow-[0_14px_20px_rgba(10,60,110,0.18)]" : "object-contain"} />
              ) : src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ikUrl(src, { w: 1600, h: 1000, fo: "auto" })} alt={vehicleAlt(car, i + 1)} width={1600} height={1000} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className="size-full object-contain" />
              ) : null}
            </div>
          ))}
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-black/[0.05] ring-inset" />

        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(Math.max(0, index - 1))} disabled={index === 0} aria-label="Foto anterior" className="press absolute top-1/2 left-2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow disabled:opacity-0 sm:grid">
              <ChevronLeft size={20} aria-hidden />
            </button>
            <button type="button" onClick={() => go(Math.min(images.length - 1, index + 1))} disabled={index === images.length - 1} aria-label="Foto siguiente" className="press absolute top-1/2 right-2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow disabled:opacity-0 sm:grid">
              <ChevronRight size={20} aria-hidden />
            </button>
            <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-2 py-1 text-[11.5px] font-semibold text-white tabular-nums backdrop-blur-md">
              {index + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="tablist" aria-label="Elegir foto">
          {images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Foto ${i + 1}`}
              onClick={() => go(i)}
              className={`relative h-14 w-[76px] shrink-0 overflow-hidden rounded-[10px] transition-opacity duration-150 ${i === index ? "ring-2 ring-ink" : "opacity-60 hover:opacity-100"}`}
            >
              {src.startsWith("/") ? (
                <Image src={src} alt="" fill sizes="76px" className={isCutoutImage(src) ? "object-contain p-1.5" : "object-cover"} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ikUrl(src, { w: 152, h: 112, fo: "auto" })} alt="" className="size-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function CarDetailSkeleton() {
  return (
    <div className="min-h-dvh">
      <WaterBackdrop />
      <div className="h-16" />
      <div className="mx-auto max-w-[1440px] px-2 pt-2 sm:px-6 lg:px-8">
        <div className="aspect-[4/3] animate-pulse rounded-[22px] bg-surface motion-reduce:animate-none sm:aspect-[16/10] lg:w-[calc(100%-420px)]" />
        <div className="mt-5 h-8 w-2/3 animate-pulse rounded-[8px] bg-surface motion-reduce:animate-none" />
        <div className="mt-3 h-8 w-1/3 animate-pulse rounded-[8px] bg-surface motion-reduce:animate-none" />
      </div>
    </div>
  );
}

/** Related listed products in the same zone: same presentation, then same water type, then the rest. */
function similarTo(car: Vehicle, vehicles: Vehicle[]) {
  // Same zone only, and never the same product (each product is listed once per zone).
  const pool = vehicles.filter((v) => v.id !== car.id && v.name !== car.name && isListed(v) && v.location === car.location);
  const ranked = [
    ...pool.filter((v) => v.category === car.category),
    ...pool.filter((v) => v.waterType === car.waterType),
    ...pool,
  ];
  return [...new Map(ranked.map((v) => [v.id, v])).values()].slice(0, 4);
}

function SoldNotice({ car, similar, onSimilarVisit }: { car: Vehicle; similar: Vehicle[]; onSimilarVisit: () => void }) {
  return (
    <section aria-labelledby="sold-title" className="mb-4 rounded-[22px] border border-black/[0.06] bg-surface-2 p-4 sm:mb-8 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[#16A34A]/10 px-2.5 text-[12px] font-semibold text-[#15803D]">
            <span aria-hidden className="size-1.5 rounded-full bg-current" /> Sin stock
          </p>
          <h2 id="sold-title" className="t-h2 mt-2">
            Sin stock por el momento
          </h2>
          <p className="t-lead mt-1">
            {vehicleTitle(car)} se agotó en {car.country}. Te mostramos alternativas disponibles, o dejanos tus datos y te avisamos
            cuando vuelva.
          </p>
        </div>
        <button
          type="button"
          onClick={onSimilarVisit}
          className="press flex h-12 shrink-0 items-center justify-center rounded-[14px] bg-ink px-5 text-[15px] font-semibold text-white"
        >
          Avisarme cuando haya stock
        </button>
      </div>
      {similar.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-6">
          {similar.map((v) => (
            <li key={v.id} className="min-w-0">
              <VehicleCard car={v} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
