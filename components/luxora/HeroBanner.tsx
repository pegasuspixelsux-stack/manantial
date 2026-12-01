"use client";

import Image from "next/image";
import { Star, Truck } from "lucide-react";
import { SITE } from "@/lib/site";
import { SlideToBrowse } from "./SlideToBrowse";
import { useEffect, useRef, useState } from "react";
import { Sheet } from "./Sheet";
import { CustomerLogin } from "./CustomerLogin";
import { OPEN_CUSTOMER_LOGIN_EVENT, PENDING_CUSTOMER_LOGIN_KEY } from "@/lib/customerSession";

/**
 * Phones: while the page sits at the very top, finger-scrolling is held so the hero stays put and
 * the "Ver productos" slider is the way into the catalog. Released for the rest of the visit as soon
 * as the page moves by any means (slider, bottom-nav "Productos", a link). Not applied when the
 * visit starts at a section (#hash) or is already scrolled; menus and sheets (role="dialog") keep
 * scrolling normally.
 */
function useHoldHeroScroll() {
  useEffect(() => {
    if (!window.matchMedia("(max-width: 639px)").matches) return;
    if (window.location.hash || window.scrollY > 0) return;
    const onTouchMove = (e: TouchEvent) => {
      if ((e.target as Element | null)?.closest?.('[role="dialog"]')) return;
      e.preventDefault();
    };
    const release = () => {
      if (window.scrollY <= 0) return;
      document.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("scroll", release);
    };
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("scroll", release, { passive: true });
    return () => {
      document.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("scroll", release);
    };
  }, []);
}

/** Top of the hero gradient — TopHeader tints the browser chrome / header with it. */
export const HERO_TOP = "#0F4C81";

/** Desktop hero cutouts (public/manantial): 20 L full height, the rest stepped down. */
const BOTTLES = [
  { src: "/manantial/manantial_600.webp", height: "h-[46%]", aspect: "aspect-[266/769]" },
  { src: "/manantial/manantial_1l.webp", height: "h-[55%]", aspect: "aspect-[242/789]" },
  { src: "/manantial/manantial_6l.webp", height: "h-[68%]", aspect: "aspect-[372/768]" },
  { src: "/manantial/manantial_20l.webp", height: "h-[82%]", aspect: "aspect-[406/791]" },
] as const;

/**
 * Homepage hero: headline over a photo of clear, rippling water (Unsplash, see CREDITS.md), with a vertical
 * brand-blue gradient from the top so the header and copy stay legible.
 * Phone: 4:5, edge to edge, rounded bottom corners only; slides up under the transparent header.
 * Tablet: 2:1 card — text left.
 * Desktop (lg+): full-bleed band — text in the left column, the water shows through on the right.
 */
/** `onCustomerSignedIn`: after a wholesale customer signs in (the page then shows their catalog). */
export function HeroBanner({ onCustomerSignedIn }: { onCustomerSignedIn?: () => void } = {}) {
  useHoldHeroScroll();
  // "Acceso mayorista": the wholesale login slides up over the hero (sized to its content, max 85dvh) instead of leaving the page.
  const [loginOpen, setLoginOpen] = useState(false);
  // After signing in, scroll to the catalog only once the sheet is gone: while it is open the page
  // scroll is locked, and iOS Safari drops a scroll started under that lock.
  const scrollAfterClose = useRef(false);
  // Opened from the footer / menu / Perfil ("Ingresar") or a /?acceso=mayorista link.
  useEffect(() => {
    const open = () => {
      sessionStorage.removeItem(PENDING_CUSTOMER_LOGIN_KEY);
      setLoginOpen(true);
    };
    if (sessionStorage.getItem(PENDING_CUSTOMER_LOGIN_KEY)) open();
    if (new URLSearchParams(window.location.search).get("acceso") === "mayorista") {
      open();
      history.replaceState(null, "", window.location.pathname + window.location.hash);
    }
    window.addEventListener(OPEN_CUSTOMER_LOGIN_EVENT, open);
    return () => window.removeEventListener(OPEN_CUSTOMER_LOGIN_EVENT, open);
  }, []);
  return (
  <>
    <section
      aria-labelledby="hero-banner-title"
      className="relative mt-0 flex min-h-[100svh] w-full flex-col overflow-hidden sm:block sm:h-[65vh] rounded-[22px] bg-[#0F4C81] text-white max-sm:-mx-2 max-sm:-mt-[calc(max(8px,env(safe-area-inset-top))+52px)] max-sm:w-[calc(100%+16px)] max-sm:rounded-t-none sm:mt-6 sm:min-h-[320px] sm:rounded-[28px] lg:-mt-[68px] lg:ml-[calc(50%-50cqw)] lg:h-[75vh] lg:min-h-[440px] lg:w-[100cqw] lg:max-w-none lg:rounded-none"
    >
      {/* The water photo lives only in the hero; the gradient keeps the white copy legible. */}
      <Image src="/hero/hero-agua.webp" alt="" fill preload sizes="100vw" className="object-cover object-center" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#0F4C81_0%,rgba(15,76,129,0.82)_24%,rgba(15,76,129,0.5)_55%,rgba(15,76,129,0.15)_85%,rgba(15,76,129,0.05)_100%)]"
      />
      <span aria-hidden className="absolute inset-0 rounded-[22px] ring-1 ring-black/[0.06] ring-inset max-sm:rounded-t-none sm:rounded-[28px] lg:hidden" />

      {/* lg: the band slides up under the transparent sticky header (68px), so the top padding adds it back */}
      <div className="relative flex flex-1 flex-col sm:block sm:h-full lg:mx-auto lg:grid lg:max-w-[1440px] lg:grid-cols-2 lg:gap-6 lg:px-8 lg:pt-[84px] lg:pb-6">
        <div className="flex flex-1 flex-col justify-center p-5 pb-[calc(env(safe-area-inset-bottom)+96px)] sm:h-full sm:pb-5 max-sm:pt-[calc(max(8px,env(safe-area-inset-top))+52px+12px)] sm:grid sm:grid-cols-[1fr_44%] sm:items-center sm:gap-4 sm:p-8 lg:col-span-2 lg:grid-cols-2 lg:gap-6 lg:p-0">
          <div className="relative w-full lg:max-w-[680px] lg:pl-10">
            {SITE.googleReviews && <GoogleRating {...SITE.googleReviews} />}
            <p className="mt-4 text-[11.5px] font-bold tracking-[0.16em] text-[#A9DDFF] uppercase sm:mt-3 max-sm:mx-auto max-sm:w-fit sm:text-[12.5px]">Agua mineral natural para empresas</p>
            <h2
              id="hero-banner-title"
              className="mt-2 font-display text-[30px] leading-[1.12] font-semibold max-sm:mx-auto max-sm:w-fit sm:mt-1.5 sm:leading-[1.06] tracking-[-0.035em] [text-shadow:0_2px_18px_rgba(5,30,60,0.35)] sm:text-[34px] lg:text-[46px]"
            >
              Agua pura de manantial,
              <br />
              <span className="text-[#9FE3FF]">directo a tu negocio</span>
            </h2>
            <p className="mt-4 max-w-[332px] text-[14px] leading-relaxed max-sm:mx-auto max-sm:w-fit text-white/90 sm:mt-2.5 sm:text-[13.5px] sm:leading-snug sm:max-w-[342px] sm:text-[15px] lg:mt-4 lg:max-w-[524px] lg:text-[17px]">
              Abastecemos restaurantes, hoteles y comercios con entregas programadas: botellas de 600 ml y 1 L y bidones de 6 L y 20 L.
            </p>

            {/* Phones/tablets: the four formats as a centered group under the copy (desktop shows them in the
                right column). */}
            <div aria-hidden className="mt-4 flex h-[min(30svh,280px)] w-full items-end justify-center gap-[22px]">
              {BOTTLES.map((b) => (
                <div key={b.src} className={`relative ${b.height} ${b.aspect}`}>
                  <Image src={b.src} alt="" fill sizes="140px" className="object-contain drop-shadow-[0_12px_14px_rgba(5,30,60,0.45)]" />
                </div>
              ))}
            </div>

            <div className="mt-8 flex w-full flex-col gap-2 sm:mt-5 sm:gap-2 sm:max-w-[340px] lg:mt-6 lg:max-w-none lg:flex-row lg:gap-3">
              <SlideToBrowse
                label="Acceso mayorista"
                hint="deslizá o tocá para ingresar"
                variant="primary"
                onComplete={() => setLoginOpen(true)}
                className="lg:w-[300px]"
              />
            </div>
            <p className="mt-5 flex items-start gap-1.5 text-[12.5px] max-sm:mx-auto max-sm:w-fit leading-snug font-medium text-white/90 sm:mt-3 sm:items-center sm:text-[12px] lg:text-[14px] lg:font-semibold">
              <Truck size={14} strokeWidth={2.25} aria-hidden className="mt-0.5 shrink-0 sm:mt-0" />
              Venta mayorista en la costa: Montevideo, Canelones, Maldonado y Rocha
            </p>
          </div>

          {/* Desktop only: the four formats as transparent cutouts over the water, stepped by size */}
          <div aria-hidden className="hidden h-full min-h-0 items-end justify-center gap-[4%] pr-[4%] pb-[4%] lg:flex">
            {BOTTLES.map((b) => (
              <div key={b.src} className={`relative ${b.height} ${b.aspect}`}>
                <Image src={b.src} alt="" fill sizes="180px" className="object-contain drop-shadow-[0_24px_28px_rgba(5,30,60,0.45)]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
    <Sheet open={loginOpen} onClose={() => setLoginOpen(false)} title="Acceso mayorista"
      hideTitle
      maxHeightClass="max-h-[85dvh]"
      onExited={() => {
        if (!scrollAfterClose.current) return;
        scrollAfterClose.current = false;
        onCustomerSignedIn?.();
      }}
    >
      <CustomerLogin
        onSignedIn={() => {
          scrollAfterClose.current = true;
          setLoginOpen(false);
        }}
        onRegister={() => setLoginOpen(false)}
      />
    </Sheet>
  </>
  );
}

/** Google rating chip: "G" mark, five stars, score and review count — links to the reviews. */
function GoogleRating({ rating, count, url }: { rating: number; count: number; url: string }) {
  const score = rating.toLocaleString("es-UY", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Calificación ${score} de 5 en Google, ${count} reseñas`}
      className="press inline-flex items-center gap-2 min-h-8 rounded-full bg-white/15 max-sm:mx-auto max-sm:flex max-sm:w-fit py-1 pr-3 pl-1.5 text-[12px] font-semibold text-white/90 ring-1 ring-white/25 backdrop-blur-sm lg:text-[13px]"
    >
      <span aria-hidden className="grid size-5 place-items-center rounded-full bg-white">
      <svg viewBox="0 0 48 48" className="size-3.5">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      </span>
      <span className="flex gap-[1px]" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} size={13} strokeWidth={0} className={i < Math.round(rating) ? "fill-[#FBBC04]" : "fill-white/30"} />
        ))}
      </span>
      <span className="tabular-nums">{score}</span>
      <span className="font-medium text-white/75">· {count} reseñas</span>
    </a>
  );
}
