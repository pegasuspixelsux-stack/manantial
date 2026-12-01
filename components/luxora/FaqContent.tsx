"use client";

import { ChevronDown } from "lucide-react";

export const FAQS: { q: string; a: string }[] = [
  {
    q: "¿Qué tipo de agua venden?",
    a: "Agua mineral natural de manantial sin gas, envasada en origen. Cada ficha de producto indica el envase y el precio por litro.",
  },
  {
    q: "¿Qué formatos tienen?",
    a: "Cuatro formatos de agua mineral sin gas: botellas de 600 ml y 1 L, bidón de 6 L con manija y bidón de 20 L para dispenser.",
  },
  {
    q: "¿Cómo funciona el bidón de 20 L retornable?",
    a: "La primera vez comprás el bidón con envase incluido. Después pagás solo la recarga: cuando te llevamos uno lleno, retiramos el vacío, que se higieniza y se vuelve a llenar.",
  },
  {
    q: "¿Venden a particulares o hacen entregas a domicilio?",
    a: "No. Vendemos solo por mayor a restaurantes, hoteles y comercios. Las entregas a negocios son de lunes a sábado en Montevideo, Canelones, Maldonado y Rocha, en el día y la franja horaria que coordinemos.",
  },
  {
    q: "¿Cómo pago?",
    a: "Al recibir el pedido, en efectivo, débito o transferencia. A empresas con cuenta mayorista también les facturamos a fin de mes.",
  },
  {
    q: "¿Tienen precios para restaurantes, hoteles o compras grandes?",
    a: "Sí. Con una cuenta mayorista accedés a precios por volumen y entregas programadas. Registrá tu negocio desde el formulario de Contacto.",
  },
  {
    q: "¿Cómo me comunico con ustedes?",
    a: "Por WhatsApp, llamando a tu centro de distribución más cercano o con el formulario de Contacto. Te respondemos a la brevedad.",
  },
];

/** FAQ accordion: native <details>, so it works without JS and is keyboard accessible. */
export function FaqContent() {
  return (
    <ul className="flex flex-col gap-2">
      {FAQS.map(({ q, a }) => (
        <li key={q}>
          <details className="group rounded-[18px] bg-[#F4F8FC] ring-1 ring-[#DCE7F2]">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 text-[15px] leading-snug font-semibold tracking-[-0.01em] text-ink">{q}</span>
              <ChevronDown size={18} aria-hidden className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <p className="px-4 pb-4 text-[14px] leading-relaxed text-muted">{a}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}
