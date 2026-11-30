"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Check, Clock, Loader2, MapPin, MessageCircle, Phone } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { createLead } from "@/lib/leads";
import { useLocations, type DealerLocation } from "@/lib/locations";
import { dealerNameOf } from "@/lib/locationsData";
import { Panel } from "./PageShell";

const WHATSAPP = process.env.NEXT_PUBLIC_DEALER_WHATSAPP?.replace(/\D/g, "") ?? "";
const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

/** Quick actions, distribution points and inquiry form: shared by /contact and the phone section on home/catalog. */
/** `heading`: optional title shown at the top of the left column (the homepage section uses it). */
export function ContactContent({ heading }: { heading?: React.ReactNode } = {}) {
  const { locations } = useLocations();

  return (
    <>
      {/* Two columns from tablet up: quick actions + distribution points (left), the form (right). */}
      <div className="grid items-start gap-2 sm:grid-cols-2 sm:gap-6 lg:gap-8">
        <div className="flex flex-col gap-4 sm:gap-6">
          {heading}
          {/* Quick actions: plain rows, no boxes (only the form is a panel) */}
          <div className={`grid gap-2 sm:gap-3 ${WHATSAPP ? "lg:grid-cols-2" : ""}`}>
            {WHATSAPP ? (
              <a
                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola, quiero hacer un pedido mayorista de agua Manantial.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="press flex min-h-14 items-center gap-3"
              >
                <span className="grid size-11 place-items-center rounded-[14px] bg-[#25D366]/15 text-[#128C7E]">
                  <MessageCircle size={20} aria-hidden />
                </span>
                <span>
                  <span className="block text-[15.5px] font-semibold">WhatsApp</span>
                  <span className="block text-[13px] text-muted">Respuesta de lunes a sábado, 8 a 20 h</span>
                </span>
              </a>
            ) : null}
            <Link href="/#catalog" className="press flex min-h-14 items-center gap-3">
              <span className="grid size-11 place-items-center rounded-[14px] bg-ink text-white">
                <CalendarDays size={20} aria-hidden />
              </span>
              <span>
                <span className="block text-[15.5px] font-semibold">Ver productos</span>
                <span className="block text-[13px] text-muted">Botellas de 600 ml y 1 L, bidones de 6 L y 20 L</span>
              </span>
            </Link>
          </div>

          {/* Distribution points */}
          <section id="showrooms" aria-labelledby="showrooms-title" className="scroll-mt-24">
            <h2 id="showrooms-title" className="t-h2 mt-2">Centros de distribución</h2>
            <ul className="mt-3 grid gap-x-6 gap-y-5 lg:grid-cols-2">
              {locations.map((l) => (
                <li key={l.id}>
                  <div>
                    <h3 className="t-h3">{l.name}</h3>
                    {l.city && l.city !== l.name && <p className="text-[13.5px] text-muted">{l.city}</p>}
                    <ul className="mt-2 flex flex-col gap-0.5 text-[14px]">
                      <li className="flex min-h-8 items-start gap-2">
                        <MapPin size={16} aria-hidden className="mt-0.5 shrink-0 text-muted" />
                        {l.address || <span className="text-muted">Dirección a confirmar</span>}
                      </li>
                      <li className="flex min-h-8 items-center gap-2">
                        <Phone size={16} aria-hidden className="shrink-0 text-muted" />
                        {l.phone ? (
                          <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className="flex min-h-11 items-center font-medium tabular-nums underline-offset-4 hover:underline">
                            {l.phone}
                          </a>
                        ) : (
                          <span className="text-muted">Teléfono a confirmar</span>
                        )}
                      </li>
                      <li className="flex min-h-8 items-center gap-2">
                        <Clock size={16} aria-hidden className="shrink-0 text-muted" />
                        {l.hours || <span className="text-muted">Horario a confirmar</span>}
                      </li>
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <InquiryForm locations={locations.map((l) => l.name)} locationRecords={locations} />
      </div>
    </>
  );
}

type Errors = Partial<Record<"name" | "phone" | "email" | "message" | "consent", string>>;

function InquiryForm({ locations, locationRecords }: { locations: string[]; locationRecords: DealerLocation[] }) {
  const ids = { name: useId(), phone: useId(), email: useId(), showroom: useId(), message: useId() };
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"form" | "sending" | "done">("form");
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const name = String(d.get("name") ?? "").trim();
    const phone = String(d.get("phone") ?? "").trim();
    const email = String(d.get("email") ?? "").trim();
    const message = String(d.get("message") ?? "").trim();
    const next: Errors = {};
    if (name.length < 2) next.name = "Ingresá tu nombre completo.";
    if (phone.replace(/\D/g, "").length < 7) next.phone = "Ingresá un teléfono o WhatsApp.";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Ingresá un email válido o dejalo vacío.";
    if (message.length < 5) next.message = "Contanos brevemente tu consulta.";
    if (!d.get("consent")) next.consent = "Necesitamos tu consentimiento para responderte.";
    setErrors(next);
    const first = (["name", "phone", "email", "message", "consent"] as const).find((k) => next[k]);
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setState("sending");
    setSubmitError(null);
    try {
      await createLead({
        customerName: name,
        phone,
        email,
        message,
        appointmentDate: null,
        appointmentSlot: null,
        vehicle: null,
        subject: `Consulta general · ${String(d.get("showroom") ?? "")}`,
        dealer: (() => {
          const loc = locationRecords.find((l) => l.name === String(d.get("showroom")));
          return loc ? { id: loc.id, name: dealerNameOf(loc), country: loc.country } : null;
        })(),
      });
      setState("done");
    } catch {
      setState("form");
      setSubmitError("No pudimos enviar tu consulta. Revisá tu conexión y volvé a intentar.");
    }
  }

  const field = (invalid: boolean) =>
    `w-full rounded-[14px] bg-surface px-4 text-[16px] text-ink outline-none placeholder:text-muted focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)] ${
      invalid ? "shadow-[0_0_0_1.5px_#D70015]" : ""
    }`;

  return (
    <Panel className="h-fit p-5 sm:p-7">
      <AnimatePresence mode="popLayout" initial={false}>
        {state === "done" ? (
          <motion.div key="done" role="status" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} className="flex flex-col items-center py-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-[#16A34A] text-white">
              <Check size={30} strokeWidth={3} aria-hidden />
            </span>
            <h2 className="t-h2 mt-4">Consulta enviada</h2>
            <p className="mt-1 max-w-[300px] text-[14.5px] text-muted">Nuestro equipo te va a contactar a la brevedad.</p>
            <button type="button" onClick={() => setState("form")} className="press mt-6 h-11 rounded-full bg-surface px-5 text-[14px] font-semibold">
              Enviar otra consulta
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={onSubmit}
            onInput={(e) => {
              const n = (e.target as HTMLInputElement).name as keyof Errors;
              if (errors[n]) setErrors((p) => ({ ...p, [n]: undefined }));
            }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="flex flex-col gap-4"
          >
            <h2 id="consulta" className="t-h2 scroll-mt-24">Envianos tu consulta</h2>
            <Field id={ids.name} label="Nombre completo" error={errors.name}>
              <input id={ids.name} name="name" autoComplete="name" className={`h-12 ${field(!!errors.name)}`} aria-invalid={!!errors.name} aria-describedby={errors.name ? `${ids.name}-e` : undefined} />
            </Field>
            <Field id={ids.phone} label="Teléfono / WhatsApp" error={errors.phone}>
              <input id={ids.phone} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+598 99 123 456" className={`h-12 tabular-nums ${field(!!errors.phone)}`} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? `${ids.phone}-e` : undefined} />
            </Field>
            <Field id={ids.email} label="Email" optional error={errors.email}>
              <input id={ids.email} name="email" type="email" inputMode="email" autoComplete="email" className={`h-12 ${field(!!errors.email)}`} aria-invalid={!!errors.email} aria-describedby={errors.email ? `${ids.email}-e` : undefined} />
            </Field>
            <Field id={ids.showroom} label="Zona">
              <select id={ids.showroom} name="showroom" className={`h-12 ${field(false)}`}>
                {locations.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </Field>
            <Field id={ids.message} label="Consulta" error={errors.message}>
              <textarea
                id={ids.message}
                name="message"
                rows={4}
                placeholder="Tengo un restaurante en Punta del Este y necesito 10 bidones de 20 L por semana…"
                className={`resize-none p-4 ${field(!!errors.message)}`}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? `${ids.message}-e` : undefined}
              />
            </Field>
            <div>
              <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] leading-snug text-muted">
                <input
                  type="checkbox"
                  name="consent"
                  className="mt-0.5 size-5 shrink-0 accent-ink"
                  aria-invalid={!!errors.consent}
                  aria-describedby={errors.consent ? "consent-e" : undefined}
                />
                <span>
                  Acepto que Manantial use mis datos para responder esta consulta, según la{" "}
                  <Link href="/privacidad" className="font-semibold text-ink underline underline-offset-2">
                    Política de privacidad
                  </Link>{" "}
                  (Ley N.º 18.331).
                </span>
              </label>
              {errors.consent && (
                <p id="consent-e" className="mt-1.5 text-[13px] text-[#D70015]">
                  {errors.consent}
                </p>
              )}
            </div>
            {submitError && <p role="alert" className="text-[13.5px] text-[#D70015]">{submitError}</p>}
            <button type="submit" disabled={state === "sending"} className="press flex h-[52px] items-center justify-center gap-2 rounded-[16px] bg-ink text-[16px] font-semibold text-white disabled:opacity-80">
              {state === "sending" && <Loader2 size={18} className="animate-spin" aria-hidden />}
              {state === "sending" ? "Enviando…" : "Enviar consulta"}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </Panel>
  );
}

function Field({ id, label, optional, error, children }: { id: string; label: string; optional?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-[13.5px] font-semibold">
        {label}
        {optional && <span className="text-[12px] font-normal text-muted">Opcional</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-e`} className="mt-1.5 text-[12.5px] text-[#D70015]">
          {error}
        </p>
      )}
    </div>
  );
}
