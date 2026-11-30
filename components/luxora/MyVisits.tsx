"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarClock, CalendarDays, MessageCircle } from "lucide-react";
import { useSyncExternalStore } from "react";
import { formatAppointment, readDemoLeads, type Lead } from "@/lib/leads";
import { formatPrice } from "@/lib/inventory";
import { isCutoutImage } from "@/lib/catalog";

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
let cache: { raw: string | null; leads: Lead[] } = { raw: null, leads: [] };
function snapshot() {
  const raw = localStorage.getItem("luxora:demo-leads");
  if (raw !== cache.raw) cache = { raw, leads: readDemoLeads() };
  return cache.leads;
}
const EMPTY: Lead[] = [];

/** Storefront "Appointments" tab: visit requests made on this device. */
export function MyVisits({ onBrowse }: { onBrowse: () => void }) {
  const leads = useSyncExternalStore(subscribe, snapshot, () => EMPTY);

  if (leads.length === 0) {
    return (
      <section aria-labelledby="visits-title" className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
        <span className="grid size-14 place-items-center rounded-full bg-surface text-ink">
          <CalendarDays size={24} aria-hidden />
        </span>
        <h1 id="visits-title" className="t-h1-page mt-4">Todavía no tenés pedidos</h1>
        <p className="mt-1 max-w-[270px] text-[14.5px] leading-snug text-muted">
          Elegí un producto y hacé tu pedido: te avisamos el día de entrega.
        </p>
        <button type="button" onClick={onBrowse} className="press mt-5 h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white">
          Ver productos
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="visits-title" className="mt-2 sm:mt-8">
      <h1 id="visits-title" className="t-h1-page">Mis visitas</h1>
      <p className="mt-1 text-[14.5px] text-muted">Nuestro equipo te va a llamar para confirmar cada solicitud.</p>
      <ul className="mt-2 grid gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
        {leads.map((l) => (
          <li key={l.id}>
            <Link href={l.vehicleId ? `/productos/${l.vehicleId}` : "/contact"} className="press flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-white p-3">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-[12px] bg-surface">
                {l.vehicleImage.startsWith("/") ? (
                  <Image src={l.vehicleImage} alt="" fill sizes="64px" className={isCutoutImage(l.vehicleImage) ? "object-contain p-1" : "object-cover"} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.vehicleImage} alt="" className="size-full object-cover" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{l.vehicleTitle}</span>
                <span className="block text-[13px] text-muted tabular-nums">{formatPrice(l.vehiclePrice)}</span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6D28D9] tabular-nums">
                  {l.appointmentDate ? (
                    <>
                      <CalendarClock size={13} aria-hidden /> {formatAppointment(l.appointmentDate, l.appointmentSlot)}
                    </>
                  ) : (
                    <>
                      <MessageCircle size={13} aria-hidden /> Consulta enviada
                    </>
                  )}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
