"use client";

import Link from "next/link";
import { Check, Droplets, MapPin, Recycle, Truck } from "lucide-react";
import { useLocations } from "@/lib/locations";
import { AccountCard } from "./AccountCard";
import { ContactContent } from "./ContactPage";
import { CATEGORIES, type Category, type CategoryFilter, type Location } from "./data";
import { SITE_LINKS } from "./MenuDrawer";

/**
 * Storefront footer. On the homepage it receives category/location handlers
 * (buttons that filter the grid); on other pages it renders plain links.
 */
type Props = {
  category?: CategoryFilter;
  location?: Location;
  onCategory?: (c: Category) => void;
  onLocation?: (l: Location) => void;
  /** Render the contact section (quick actions, distribution points, form) below the footer. */
  withContact?: boolean;
  className?: string;
};

const PROMISES = [
  { icon: Droplets, label: "Agua mineral natural" },
  { icon: Truck, label: "Entregas programadas" },
  { icon: Recycle, label: "Envases retornables" },
];

export function SiteFooter({ category, location, onCategory, onLocation, withContact = false, className = "" }: Props) {
  const { locations } = useLocations();
  return (
    <>
      {/* Phones reach contact through the "Contacto" collapsible above, so this is sm+ only. */}
      {withContact && (
        <section id="contacto-form" aria-labelledby="contact-section-title" className="glass mt-14 scroll-mt-24 rounded-[28px] p-8 max-sm:hidden lg:p-12">
          <ContactContent
            heading={
              <div>
                <p className="text-[12.5px] font-bold tracking-[0.16em] text-accent uppercase">Contacto</p>
                <h2 id="contact-section-title" className="mt-2 font-display text-[36px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink lg:text-[42px]">
                  Hablemos de tu pedido
                </h2>
                <p className="mt-3 max-w-[460px] text-[15.5px] leading-relaxed text-muted">
                  Pedidos mayoristas para restaurantes, hoteles y comercios. Escribinos por WhatsApp o dejanos tu consulta y te respondemos en el
                  día.
                </p>
              </div>
            }
          />
        </section>
      )}
      <footer className={`glass mt-2 rounded-[22px] px-5 pt-7 pb-6 sm:mt-14 sm:rounded-[28px] sm:px-8 sm:pt-9 lg:px-12 lg:pt-12 ${className}`}>
        <h2 className="sr-only">Información del sitio</h2>
        <div className="grid gap-8 sm:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12">
          <div className="sm:col-span-3 lg:col-span-1">
            {/* Same wordmark as the top bar title */}
            <Link href="/" className="inline-flex min-h-11 items-center text-[22px] leading-[1.15] font-semibold tracking-[-0.03em] whitespace-nowrap text-ink sm:text-[26px]">
              Manantial
            </Link>
            <p className="text-[12px] font-semibold tracking-[0.16em] text-muted uppercase">Agua mineral natural</p>
            <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-muted">
              Agua mineral de manantial para restaurantes, hoteles y comercios, con entregas en la costa: Montevideo, Canelones, Maldonado y Rocha.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {PROMISES.map(({ icon: Icon, label }) => (
                <li key={label} className="flex h-9 items-center gap-1.5 rounded-full bg-[#F4F8FC] px-3 ring-1 ring-[#DCE7F2] text-[13px] font-medium text-ink">
                  <Icon size={15} strokeWidth={2.25} aria-hidden className="text-accent" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <FooterColumn title="Manantial">
            {SITE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={LINK}>
                  {l.label}
                </Link>
              </li>
            ))}
          </FooterColumn>

          <FooterColumn title="Productos">
            {CATEGORIES.map((c) =>
              onCategory ? (
                <FooterButton key={c} active={c === category} onClick={() => onCategory(c)}>
                  {c}
                </FooterButton>
              ) : (
                <li key={c}>
                  <Link href="/#catalog" className={LINK}>
                    {c}
                  </Link>
                </li>
              ),
            )}
          </FooterColumn>

          <FooterColumn title="Zonas">
            {locations.map(({ id, name }) =>
              onLocation ? (
                <FooterButton key={id} active={name === location} onClick={() => onLocation(name)} icon>
                  {name}
                </FooterButton>
              ) : (
                <li key={id}>
                  <Link href="/#catalog" className={LINK}>
                    <MapPin size={14} strokeWidth={2.25} aria-hidden className="shrink-0" />
                    {name}
                  </Link>
                </li>
              ),
            )}
          </FooterColumn>
        </div>

        {/* Account access lives here now (moved out of the top bar). */}
        <section aria-label="Cuenta" className="mt-6 sm:mt-8">
          <AccountCard />
        </section>

        <div className="mt-6 flex flex-col gap-1 border-t border-[#DCE7F2] pt-5 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular-nums">© 2026 Manantial. Todos los derechos reservados.</p>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4">
            <Link href="/privacidad" className="inline-flex min-h-8 items-center hover:text-ink">
              Política de privacidad
            </Link>
            <Link href="/terminos" className="inline-flex min-h-8 items-center hover:text-ink">
              Términos y condiciones
            </Link>
            <span>Precios en UYU, no incluyen IVA.</span>
          </nav>
        </div>
      </footer>
      <p className="mx-auto mt-3 mb-2 w-fit text-center text-[12.5px] font-medium text-muted sm:mt-4 lg:rounded-full lg:bg-white lg:px-4 lg:py-1.5 lg:ring-1 lg:ring-[#DCE7F2]">
        Gestionado por{" "}
        <a href="https://pegasuspixels.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0F4C81] underline underline-offset-4">
          Pegasus Pixels
        </a>
      </p>
    </>
  );
}

const LINK = "-mx-2 flex min-h-11 items-center gap-1.5 rounded-[10px] px-2 text-[14.5px] text-muted transition-colors duration-150 hover:text-ink";

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <nav aria-label={title}>
      <h3 className="text-[13px] font-semibold tracking-[0.08em] text-ink uppercase">{title}</h3>
      <ul className="mt-2 flex flex-col">{children}</ul>
    </nav>
  );
}

function FooterButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon?: boolean; children: React.ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "true" : undefined}
        className={`-mx-2 flex min-h-11 items-center gap-1.5 rounded-[10px] px-2 text-left text-[14.5px] transition-colors duration-150 hover:text-ink ${
          active ? "font-semibold text-ink" : "text-muted"
        }`}
      >
        {icon && <MapPin size={14} strokeWidth={2.25} aria-hidden className="shrink-0" />}
        {children}
        {active && <Check size={15} strokeWidth={2.5} aria-hidden className="text-accent" />}
      </button>
    </li>
  );
}
