"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { useId, useMemo, useState, type FormEvent } from "react";
import { formatPrice, vehicleTitle, type Vehicle } from "@/lib/inventory";
import { createLead, formatAppointment, TIME_SLOTS, type TimeSlot } from "@/lib/leads";
import { Sheet } from "./Sheet";

/** visit = order with delivery slot; inquiry = question / bulk quote; similar = out of stock, notify me. */
export type VisitMode = "visit" | "inquiry" | "similar";
const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

export function ScheduleVisitSheet({ car, mode, onClose }: { car: Vehicle; mode: VisitMode | null; onClose: () => void }) {
  return (
    <Sheet open={mode !== null} onClose={onClose} title={mode === "inquiry" ? "Consultar precio por cantidad" : mode === "similar" ? "Avisarme cuando haya stock" : "Hacer un pedido mayorista"}>
      {mode && <VisitForm key={mode} car={car} mode={mode} onDone={onClose} />}
    </Sheet>
  );
}

type Errors = Partial<Record<"name" | "phone" | "email" | "date" | "slot", string>>;

function nextDays(count: number) {
  const out: Date[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  for (let i = 1; out.length < count; i++) {
    const day = new Date(d);
    day.setDate(d.getDate() + i);
    out.push(day);
  }
  return out;
}

function VisitForm({ car, mode, onDone }: { car: Vehicle; mode: VisitMode; onDone: () => void }) {
  const ids = { name: useId(), phone: useId(), email: useId(), message: useId() };
  const days = useMemo(() => nextDays(10), []);
  const [date, setDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"form" | "sending" | "done">("form");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ phone: string; when: string | null } | null>(null);
  // Orders collect a delivery day + time slot.
  const isVisit = mode === "visit";
  const isSimilar = mode === "similar";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const name = String(d.get("name") ?? "").trim();
    const phone = String(d.get("phone") ?? "").trim();
    const email = String(d.get("email") ?? "").trim();
    const next: Errors = {};
    if (name.length < 2) next.name = "Ingresá tu nombre completo.";
    if (phone.replace(/\D/g, "").length < 7) next.phone = "Ingresá un teléfono o WhatsApp.";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Ingresá un email válido o dejalo vacío.";
    if (isVisit && !date) next.date = "Elegí un día de entrega.";
    if (isVisit && !slot) next.slot = "Elegí un horario.";
    setErrors(next);
    const first = (["name", "phone", "email"] as const).find((k) => next[k]);
    if (first) {
      form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (next.date || next.slot) return;

    let appointmentDate: Date | null = null;
    if (isVisit && date && slot) {
      appointmentDate = new Date(date);
      appointmentDate.setHours(TIME_SLOTS.find((t) => t.id === slot)!.hour, 0, 0, 0);
    }

    setState("sending");
    setSubmitError(null);
    try {
      await createLead({
        customerName: name,
        phone,
        email,
        message: String(d.get("message") ?? ""),
        appointmentDate,
        appointmentSlot: isVisit ? slot : null,
        vehicle: car,
        // Keep the product linked for attribution, but label the request clearly for sales.
        subject: isSimilar ? `Aviso de stock: ${vehicleTitle(car)}` : undefined,
      });
      setSummary({ phone, when: appointmentDate ? formatAppointment(appointmentDate, slot) : null });
      setState("done");
    } catch {
      setState("form");
      setSubmitError("No pudimos enviar tu solicitud. Revisá tu conexión y volvé a intentar.");
    }
  }

  const field = (invalid: boolean) =>
    `h-12 w-full rounded-[14px] bg-surface px-4 text-[16px] text-ink outline-none transition-shadow duration-200 placeholder:text-muted focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)] ${
      invalid ? "shadow-[0_0_0_1.5px_#D70015]" : ""
    }`;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {state === "done" && summary ? (
        <motion.div
          key="done"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={SPRING}
          className="flex flex-col items-center px-2 pt-4 pb-2 text-center"
          role="status"
        >
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...SPRING, delay: 0.05 }}
            className="grid size-16 place-items-center rounded-full bg-[#16A34A] text-white"
          >
            <Check size={30} strokeWidth={3} aria-hidden />
          </motion.span>
          <h3 className="mt-4 text-[22px] font-bold tracking-[-0.02em]">{isVisit ? "Pedido recibido" : isSimilar ? "Te vamos a avisar" : "Consulta enviada"}</h3>
          <p className="mt-1 max-w-[300px] text-[14.5px] leading-snug text-muted">
            Te vamos a escribir al <span className="font-semibold text-ink tabular-nums">{summary.phone}</span>
            {isVisit ? " para confirmar la entrega y el pago." : isSimilar ? " apenas vuelva a haber stock." : " a la brevedad."}
          </p>
          <CarSummary car={car} when={summary.when} />
          <button type="button" onClick={onDone} className="press mt-6 h-12 w-full rounded-[14px] bg-ink text-[15.5px] font-semibold text-white">
            Listo
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          onSubmit={onSubmit}
          // Clear a field's error as soon as the buyer edits it.
          onInput={(e) => {
            const name = (e.target as HTMLInputElement).name as keyof Errors;
            if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
          }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }} className="flex flex-col gap-5 pt-1">
          <CarSummary car={car} note={isSimilar ? "Sin stock por el momento" : undefined} />

          <div className="flex flex-col gap-4">
            <Field id={ids.name} label="Nombre completo" error={errors.name}>
              <input id={ids.name} name="name" autoComplete="name" className={field(!!errors.name)} aria-invalid={!!errors.name} aria-describedby={errors.name ? `${ids.name}-e` : undefined} />
            </Field>
            <Field id={ids.phone} label="Teléfono / WhatsApp" error={errors.phone}>
              <input id={ids.phone} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+598 99 123 456" className={`${field(!!errors.phone)} tabular-nums`} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? `${ids.phone}-e` : undefined} />
            </Field>
            <Field id={ids.email} label="Email" optional error={errors.email}>
              <input id={ids.email} name="email" type="email" inputMode="email" autoComplete="email" className={field(!!errors.email)} aria-invalid={!!errors.email} aria-describedby={errors.email ? `${ids.email}-e` : undefined} />
            </Field>
          </div>

          {isVisit && (
            <>
              <fieldset>
                <legend className="mb-2 text-[13.5px] font-semibold">Día de entrega</legend>
                <div role="radiogroup" aria-label="Día de entrega" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
                  {days.map((d) => {
                    const closed = d.getDay() === 0;
                    const active = date?.getTime() === d.getTime();
                    return (
                      <button
                        key={d.toISOString()}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={closed}
                        aria-label={`${d.toLocaleDateString("es-UY", { weekday: "long", month: "long", day: "numeric" })}${closed ? ", sin reparto" : ""}`}
                        onClick={() => {
                          setDate(d);
                          setErrors((e) => ({ ...e, date: undefined }));
                        }}
                        className={`press relative flex h-[68px] w-14 shrink-0 flex-col items-center justify-center rounded-[14px] transition-colors duration-150 disabled:opacity-35 ${
                          active ? "text-white" : "bg-surface text-ink"
                        }`}
                      >
                        {active && <motion.span layoutId="visit-day" aria-hidden className="absolute inset-0 rounded-[14px] bg-ink" transition={SPRING} />}
                        <span className={`relative text-[11.5px] font-medium ${active ? "text-white/75" : "text-muted"}`}>
                          {d.toLocaleDateString("es-UY", { weekday: "short" })}
                        </span>
                        <span className="relative text-[18px] font-bold tabular-nums">{d.getDate()}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[12.5px] text-muted">{errors.date ? <span className="text-[#D70015]">{errors.date}</span> : "No hacemos reparto los domingos."}</p>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-[13.5px] font-semibold">Franja horaria</legend>
                <div role="radiogroup" aria-label="Horario" className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((t) => {
                    const active = slot === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setSlot(t.id);
                          setErrors((e) => ({ ...e, slot: undefined }));
                        }}
                        className={`press relative flex min-h-14 flex-col items-center justify-center rounded-[14px] px-1 transition-colors duration-150 ${active ? "text-white" : "bg-surface text-ink"}`}
                      >
                        {active && <motion.span layoutId="visit-slot" aria-hidden className="absolute inset-0 rounded-[14px] bg-ink" transition={SPRING} />}
                        <span className="relative text-[14px] font-semibold">{t.label}</span>
                        <span className={`relative text-[11.5px] tabular-nums ${active ? "text-white/75" : "text-muted"}`}>{t.range}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.slot && <p className="mt-1.5 text-[12.5px] text-[#D70015]">{errors.slot}</p>}
              </fieldset>
            </>
          )}

          <Field id={ids.message} label={isVisit ? "Dirección y cantidad" : isSimilar ? "Mensaje" : "Tu consulta"} optional>
            <textarea
              id={ids.message}
              name="message"
              rows={3}
              placeholder={isVisit ? "Av. Brasil 2450, apto 3 · Quiero 2 unidades…" : isSimilar ? "¿Cuándo vuelve a entrar?" : "Necesito 20 bidones por mes para la oficina…"}
              className="w-full resize-none rounded-[14px] bg-surface p-4 text-[16px] outline-none placeholder:text-muted focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]"
            />
          </Field>

          {submitError && <p role="alert" className="text-[13.5px] text-[#D70015]">{submitError}</p>}

          <button
            type="submit"
            disabled={state === "sending"}
            className="press flex h-[52px] items-center justify-center gap-2 rounded-[16px] bg-ink text-[16px] font-semibold text-white disabled:opacity-80"
          >
            {state === "sending" && <Loader2 size={18} className="animate-spin" aria-hidden />}
            {state === "sending" ? "Enviando…" : isVisit ? "Hacer pedido" : isSimilar ? "Avisarme" : "Enviar consulta"}
          </button>
          <p className="-mt-2 text-center text-[12px] text-muted">
            Al enviar aceptás que usemos tus datos para gestionar este pedido, según la{" "}
            <Link href="/privacidad" className="font-semibold text-ink underline underline-offset-2">
              Política de privacidad
            </Link>{" "}
            y los{" "}
            <Link href="/terminos" className="font-semibold text-ink underline underline-offset-2">
              Términos
            </Link>
            .
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

function CarSummary({ car, when, note }: { car: Vehicle; when?: string | null; note?: string }) {
  const src = car.images[0] ?? "";
  return (
    <div className="mt-5 flex w-full items-center gap-3 rounded-[16px] border border-black/[0.06] p-2.5 text-left first:mt-0">
      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#EAF4FB]">
        {src.startsWith("/") ? (
          <Image src={src} alt="" fill sizes="64px" className="object-contain" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-contain" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold">
          {vehicleTitle(car)}
        </span>
        <span className="block text-[13px] text-muted tabular-nums">{when ?? note ?? formatPrice(car.price)}</span>
      </span>
    </div>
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
