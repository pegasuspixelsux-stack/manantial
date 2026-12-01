"use client";

import Link from "next/link";
import { useId } from "react";
import { ArrowRight, Building2, MessageCircle, ShoppingCart, Truck } from "lucide-react";
import { FaqContent } from "./FaqContent";

const STEPS = [
  { icon: MessageCircle, title: "Contactanos", body: "Contanos qué tipo de negocio tenés, tu zona y cuánta agua usás por semana." },
  { icon: Building2, title: "Creá tu cuenta mayorista", body: "Te habilitamos una cuenta con precios por volumen y facturación para tu empresa." },
  { icon: ShoppingCart, title: "Hacé tu pedido", body: "Elegí botellas de 600 ml y 1 L o bidones de 6 L y 20 L, cuando lo necesites." },
  { icon: Truck, title: "Te lo entregamos", body: "Llevamos el pedido a tu negocio en Montevideo, Canelones, Maldonado o Rocha, en el día coordinado." },
];

/**
 * Homepage "Cómo trabajamos": the four steps of the wholesale flow.
 * `className` sets the outer spacing/visibility (the phone collapsible renders it bare).
 */
export function HowWeWorkSection({ className = "mt-8 sm:mt-16 lg:mt-20" }: { className?: string }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={className}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="px-1">
          <p className="text-[12px] font-bold tracking-[0.16em] text-accent uppercase sm:text-[12.5px]">Cómo trabajamos</p>
          <h2 id={titleId} className="mt-2 font-display text-[28px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-[36px] lg:text-[42px]">
            Del manantial a tu negocio, en 4 pasos
          </h2>
        </div>
        <Link
          href="/contact#consulta"
          className="press inline-flex h-11 shrink-0 items-center gap-1.5 self-start rounded-full bg-ink px-5 text-[14px] font-semibold text-white sm:self-auto"
        >
          Empezar ahora <ArrowRight size={16} strokeWidth={2.5} aria-hidden />
        </Link>
      </div>

      <ol className="mt-5 grid gap-2 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="rounded-[22px] bg-[#F4F8FC] p-5 ring-1 ring-[#DCE7F2] sm:p-6">
            <div className="flex items-center justify-between">
              <span className="grid size-11 place-items-center rounded-[14px] bg-[#0A4C86] text-white">
                <Icon size={20} aria-hidden />
              </span>
              <span className="font-display text-[28px] leading-none font-semibold text-[#0F4C81]/25 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3 className="t-h3 mt-4">{title}</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Homepage FAQ accordion (on the gray panel so the white rows read as cards). */
export function FaqSection({ className = "mt-8 sm:mt-16 lg:mt-20" }: { className?: string }) {
  return (
    <section aria-labelledby="faq-title" className={`${className} glass rounded-[22px] p-4 sm:rounded-[28px] sm:p-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12 lg:p-12`}>
      <div className="px-1 pb-4 lg:pb-0">
        <p className="text-[12px] font-bold tracking-[0.16em] text-accent uppercase sm:text-[12.5px]">Preguntas frecuentes</p>
        <h2 id="faq-title" className="mt-2 font-display text-[28px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-[36px] lg:text-[42px]">
          Todo lo que necesitás saber
        </h2>
        <p className="mt-3 max-w-[380px] text-[15px] leading-relaxed text-muted">
          ¿No encontrás tu respuesta?{" "}
          <Link href="/contact#consulta" className="font-semibold text-accent underline-offset-4 hover:underline">
            Escribinos
          </Link>
          .
        </p>
      </div>
      <FaqContent />
    </section>
  );
}
