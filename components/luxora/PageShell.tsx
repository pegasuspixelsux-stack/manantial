"use client";

import Link from "next/link";
import { WaterBackdrop } from "./WaterBackdrop";
import { MotionConfig } from "motion/react";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { BurgerMenu } from "./MenuDrawer";
import { SiteFooter } from "./SiteFooter";

export type Crumb = { name: string; href?: string };

/** Shared storefront shell for content pages: header (logo + burger), breadcrumb, page header, footer. */
export function PageShell({
  eyebrow,
  title,
  intro,
  breadcrumb,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  breadcrumb?: Crumb[];
  children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh">
        <WaterBackdrop />
        <header className="[--color-ink:#fff] [--color-muted:rgba(255,255,255,0.82)] [--color-accent:#a8dcff] sticky top-0 z-40 bg-[rgba(30,70,110,0.45)] backdrop-blur-xl backdrop-saturate-[1.6] shadow-[inset_0_-1px_0_rgba(255,255,255,0.3)] text-white">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-2 sm:px-6 lg:px-8">
            {/* Brand mark is a link, never a heading */}
            <Link href="/" aria-label="Manantial, inicio" className="flex h-11 items-center px-0 text-[19px] font-semibold tracking-[-0.03em] text-ink">
              Manantial
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/#catalog" className="press hidden h-11 items-center rounded-full px-4 text-[14.5px] font-medium text-ink hover:bg-surface-2 sm:flex">
                Ver productos
              </Link>
              <BurgerMenu />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+32px)] sm:px-6 sm:pt-6 lg:px-8">
          <div className="glass-strong rounded-[22px] p-4 sm:rounded-[28px] sm:p-8">
          {breadcrumb && <Breadcrumb items={breadcrumb} />}
          <div className={breadcrumb ? "mt-1 sm:mt-4" : ""}>
            {eyebrow && <p className="text-[12px] font-semibold tracking-[0.16em] text-muted uppercase sm:text-[13px]">{eyebrow}</p>}
            <h1 className="t-h1-page mt-1 max-w-[22ch]">{title}</h1>
            {intro && <div className="t-lead mt-2 sm:mt-3">{intro}</div>}
          </div>
          <div className="mt-4 sm:mt-8">{children}</div>
          </div>
          <SiteFooter />
        </main>
      </div>
    </MotionConfig>
  );
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="flex flex-wrap items-center text-[13px] text-muted">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${c.name}-${i}`} className="flex min-w-0 items-center">
              {c.href && !last ? (
                <Link href={c.href} className="-mx-1 flex min-h-11 min-w-11 items-center justify-center rounded-[8px] px-1 hover:text-ink">
                  {c.name}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="flex min-h-11 min-w-0 items-center truncate font-medium text-ink">
                  {c.name}
                </span>
              )}
              {!last && <ChevronRight size={14} aria-hidden className="mx-1 shrink-0 text-muted-2" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** White card with the shared hairline border. */
export function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-[22px] bg-white/10 ring-1 ring-white/25 ${className}`}>{children}</div>;
}
