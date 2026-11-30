"use client";

import { useEffect, useState } from "react";
import { Bell, ChevronDown, MapPin } from "lucide-react";
import { BurgerMenu } from "./MenuDrawer";
import type { Location } from "./data";
import { HERO_TOP } from "./HeroBanner";

type Props = {
  location: Location;
  unreadCount: number;
  onLocationClick: () => void;
  onNotificationsClick: () => void;
  /** Render the title as the page <h1> (Inicio tab); other tabs have their own h1. */
  titleIsH1?: boolean;
  /** Desktop: header sits on the hero color (light text) and blurs once the page scrolls. */
  onHero?: boolean;
};

/**
 * Phone:   [burger]      Manantial      [pin][bell]   (title centred on screen, header sticky)
 * Tablet+: Manantial              [📍 Uruguay ⌄][bell][burger]
 * Phone with `onHero`: transparent with light text over the hero, white frosted once scrolled.
 * Desktop (lg+): sticky; with `onHero` the band is the hero color and turns translucent + blurred on scroll.
 */
/** Top of the hero gradient — the status-bar / header tint over the hero (phone and desktop). */
const HERO_TOP_COLOR = HERO_TOP;
const HERO_BAND_COLOR = HERO_TOP;

export function TopHeader({ location, unreadCount, onLocationClick, onNotificationsClick, titleIsH1 = true, onHero = false }: Props) {
  const Title = titleIsH1 ? "h1" : "p";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Full-bleed band behind the header (pseudo-element spans the viewport via cqw).
  // On the hero it is fully transparent at the top (the hero runs underneath) and frosts on scroll.
  const band = onHero
    ? scrolled
      ? "lg:before:bg-[#0A4C86]/75 lg:before:backdrop-blur-xl lg:before:backdrop-saturate-150 lg:before:shadow-[0_8px_24px_-16px_rgba(0,0,0,0.45)]"
      : "lg:before:bg-transparent"
    : scrolled
      ? "lg:before:bg-white/80 lg:before:backdrop-blur-xl lg:before:backdrop-saturate-150 lg:before:shadow-[0_1px_0_rgba(0,0,0,0.06)]"
      : "lg:before:bg-white";
  const chip = onHero ? "lg:text-white lg:hover:bg-white/15" : "";
  // Phone: clear over the hero until the page scrolls, then the usual white frosted bar.
  const phoneClear = onHero && !scrolled;
  const phoneBar = phoneClear
    ? // Fades from the hero's top tone to clear: invisible over the photo, but gives browsers that
      // sample the sticky header (iOS Safari) the right color for the status-bar area.
      "max-sm:bg-[linear-gradient(to_bottom,#0A4C86,rgba(10,76,134,0))]"
    : "max-sm:bg-white/90 max-sm:backdrop-blur-xl max-sm:backdrop-saturate-150";
  // Immersive browser chrome: tint the status/tab bar to match what sits under it.
  // Phone: the hero's scrimmed sky while the header is clear, white once it frosts.
  // Desktop: the hero band's blue (clear or frosted). Tablet: white header, white chrome.
  useEffect(() => {
    if (!onHero) return;
    const color = window.matchMedia("(min-width: 1024px)").matches
      ? HERO_BAND_COLOR
      : window.matchMedia("(max-width: 639px)").matches && phoneClear
        ? HERO_TOP_COLOR
        : "#ffffff";
    let metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    if (metas.length === 0) {
      const m = document.createElement("meta");
      m.name = "theme-color";
      document.head.appendChild(m);
      metas = [m];
    }
    const prev = metas.map((m) => m.content);
    metas.forEach((m) => (m.content = color));
    return () => metas.forEach((m, k) => (m.content = prev[k] || "#ffffff"));
  }, [onHero, phoneClear]);
  const phoneChip = phoneClear ? "max-sm:text-white max-sm:[filter:drop-shadow(0_1px_4px_rgba(0,0,0,0.3))]" : "";
  return (
    <header className={`relative flex items-center justify-between gap-3 pt-[max(8px,env(safe-area-inset-top))] max-sm:sticky max-sm:top-0 max-sm:z-30 max-sm:-mx-2 max-sm:px-2 max-sm:pb-2 max-sm:transition-[background-color] max-sm:duration-200 ${phoneBar} sm:pt-[max(12px,env(safe-area-inset-top))] lg:sticky lg:top-0 lg:z-30 lg:pb-3 lg:before:absolute lg:before:inset-y-0 lg:before:left-1/2 lg:before:-z-10 lg:before:w-[100cqw] lg:before:-translate-x-1/2 lg:before:transition-[background-color,box-shadow] lg:before:duration-200 lg:before:content-[''] ${band}`}>
      {/* Phone only: burger on the left */}
      <div className="shrink-0 sm:hidden">
        <BurgerMenu className={phoneChip} />
      </div>

      <Title className={`truncate font-display text-[18px] leading-[1.15] font-semibold tracking-[-0.03em] whitespace-nowrap text-ink max-sm:pointer-events-none max-sm:absolute max-sm:top-[max(8px,env(safe-area-inset-top))] max-sm:left-1/2 max-sm:flex max-sm:h-11 max-sm:-translate-x-1/2 max-sm:items-center min-[375px]:text-[20px] min-[430px]:text-[22px] sm:min-w-0 sm:text-[30px] xl:text-[34px] ${onHero ? "lg:text-white" : ""} ${phoneClear ? "max-sm:text-white max-sm:[text-shadow:0_1px_8px_rgba(0,0,0,0.25)]" : ""}`}>
        Manantial
        <span className="sr-only"> · Agua mineral</span>
      </Title>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onLocationClick}
          aria-haspopup="dialog"
          aria-label={`Ubicación actual: ${location}. Cambiar ubicación`}
          className={`press grid size-11 place-items-center rounded-full text-[14px] font-medium tracking-[-0.01em] text-ink sm:flex sm:w-auto sm:items-center sm:gap-1.5 sm:pr-3.5 sm:pl-3 hover:bg-black/5 ${chip} ${phoneChip}`}
        >
          <MapPin size={17} strokeWidth={2.25} aria-hidden className="shrink-0" />
          <span className="hidden max-w-[140px] truncate sm:inline">{location}</span>
          <ChevronDown size={15} strokeWidth={2.25} aria-hidden className={`hidden shrink-0 text-muted sm:block ${onHero ? "lg:text-white/75" : ""}`} />
        </button>
        <button
          type="button"
          onClick={onNotificationsClick}
          aria-haspopup="dialog"
          aria-label={unreadCount > 0 ? `Notificaciones, ${unreadCount} sin leer` : "Notificaciones"}
          className={`press relative grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-black/5 ${chip} ${phoneChip}`}
        >
          <Bell size={19} strokeWidth={2} aria-hidden />
          {unreadCount > 0 && (
            <span aria-hidden className="absolute top-[11px] right-[12px] size-2 rounded-full bg-[#FF3B30] " />
          )}
        </button>
        {/* Tablet/desktop: burger on the right */}
        <div className="hidden shrink-0 sm:block">
          <BurgerMenu className={chip} />
        </div>
      </div>
    </header>
  );
}
