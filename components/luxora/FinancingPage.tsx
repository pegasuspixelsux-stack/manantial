"use client";

import Link from "next/link";
import { ArrowRight, Baby, CookingPot, Droplets, Sun } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { PageShell, Panel } from "./PageShell";

/**
 * Household water calculator: a visitor tool to estimate how much drinking water a home needs.
 * Informative only — there is no subscription or plan behind it.
 * (File/export names are kept from the earlier "abono" page to avoid churn in imports.)
 */

const JUG_LITERS = 20;
/** Drinking water per adult per day (litres), a common planning figure. */
const DRINK_ADULT = 2;
/** Children drink roughly half. */
const DRINK_CHILD = 1;
/** Cooking (pasta, rice, mate, coffee…) per person per day when cooked with mineral water. */
const COOKING_PER_PERSON = 0.5;
/** Extra in hot weather. */
const SUMMER_FACTOR = 1.3;

export function FinancingPage() {
  return (
    <PageShell
      breadcrumb={[{ name: "Inicio", href: "/" }, { name: "Calculadora de agua" }]}
      eyebrow="Calculadora de agua"
      title="¿Cuánta agua necesita tu casa?"
      intro="Contá cuántos son en tu hogar y te mostramos cuántos litros toman por día, por semana y por mes, y a cuántos bidones de 20 L equivale."
    >
      <FinancingContent />
    </PageShell>
  );
}

/** Calculator + how it's estimated: shared by /calculadora and the phone section on home/catalog. */
export function FinancingContent() {
  const ids = { adults: useId(), children: useId() };
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(1);
  const [cooking, setCooking] = useState(true);
  const [summer, setSummer] = useState(false);

  const r = useMemo(() => {
    const people = adults + children;
    const perDay = (adults * DRINK_ADULT + children * DRINK_CHILD + (cooking ? people * COOKING_PER_PERSON : 0)) * (summer ? SUMMER_FACTOR : 1);
    const perWeek = perDay * 7;
    const perMonth = perDay * 30;
    return { perDay, perWeek, perMonth, jugsWeek: perWeek / JUG_LITERS, jugsMonth: Math.ceil(perMonth / JUG_LITERS) };
  }, [adults, children, cooking, summer]);

  const liters = (n: number) => `${n.toLocaleString("es-UY", { maximumFractionDigits: n < 10 ? 1 : 0 })} L`;

  return (
    <>
      <div className="grid gap-2 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        {/* Inputs */}
        <Panel className="p-5 sm:p-7">
          <h2 className="t-h2">Tu hogar</h2>
          <div className="mt-5 grid gap-6">
            <Stepper id={ids.adults} label="Adultos" value={adults} min={1} max={12} onChange={setAdults} />
            <Stepper id={ids.children} label="Niños" value={children} min={0} max={10} onChange={setChildren} />
            <div className="grid gap-2">
              <Toggle checked={cooking} onChange={setCooking} icon={CookingPot} label="También cocinamos con agua mineral" hint="Mate, café, pasta, arroz…" />
              <Toggle checked={summer} onChange={setSummer} icon={Sun} label="Época de calor" hint="Se toma alrededor de un 30% más" />
            </div>
          </div>
        </Panel>

        {/* Result */}
        <div className="flex flex-col gap-2 sm:gap-4">
          <Panel className="p-5 sm:p-7 lg:sticky lg:top-24">
            <p className="text-[13.5px] font-medium text-muted">Tu casa necesita por mes</p>
            <p aria-live="polite" className="mt-1 text-[40px] leading-none font-bold tracking-[-0.03em] text-ink tabular-nums">
              {liters(r.perMonth)}
            </p>
            <p className="mt-1 text-[13px] text-muted tabular-nums">
              Unos {r.jugsMonth} {r.jugsMonth === 1 ? "bidón" : "bidones"} de 20 L al mes
            </p>
            <dl className="mt-5 grid gap-2.5 border-t border-black/[0.06] pt-4 text-[14px]">
              <Row label="Por día" value={liters(r.perDay)} />
              <Row label="Por semana" value={liters(r.perWeek)} />
              <Row
                label="Bidones de 20 L por semana"
                value={r.jugsWeek.toLocaleString("es-UY", { maximumFractionDigits: 1 })}
              />
              <Row label="Por mes" value={liters(r.perMonth)} strong />
            </dl>
            <Link
              href="/productos"
              className="press mt-6 flex h-[52px] items-center justify-center gap-2 rounded-[16px] bg-ink text-[16px] font-semibold text-white"
            >
              Ver productos <ArrowRight size={17} aria-hidden />
            </Link>
            <p className="mt-3 text-[12px] leading-snug text-muted">
              Estimación orientativa. El consumo real depende de la edad, la actividad física y el clima.
            </p>
          </Panel>
        </div>
      </div>

      <section aria-labelledby="how-title" className="mt-4 sm:mt-12">
        <h2 id="how-title" className="t-h2">Cómo lo calculamos</h2>
        <ul className="mt-2 grid gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4 lg:gap-8">
          {[
            { icon: Droplets, title: `${DRINK_ADULT} L por adulto`, body: "Lo que se recomienda tomar por día, entre agua sola y otras bebidas." },
            { icon: Baby, title: `${DRINK_CHILD} L por niño`, body: "Los más chicos toman aproximadamente la mitad que un adulto." },
            { icon: CookingPot, title: `+${COOKING_PER_PERSON.toLocaleString("es-UY")} L para cocinar`, body: "Por persona y por día, si usás agua mineral para el mate, el café o la comida." },
            { icon: Sun, title: "+30% con calor", body: "En verano o con mucha actividad física conviene tener más agua a mano." },
          ].map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Panel className="h-full p-5">
                <span className="grid size-10 place-items-center rounded-[12px] bg-surface text-ink">
                  <Icon size={19} aria-hidden />
                </span>
                <h3 className="t-h3 mt-4">{title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted">{body}</p>
              </Panel>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Stepper({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const btn = "press grid size-11 place-items-center rounded-full bg-surface text-[20px] font-semibold text-ink disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Quitar ${label.toLowerCase()}`}>
          −
        </button>
        <output id={id} aria-live="polite" className="w-6 text-center text-[17px] font-semibold tabular-nums">
          {value}
        </output>
        <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Sumar ${label.toLowerCase()}`}>
          +
        </button>
      </div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  icon: Icon,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  icon: typeof Sun;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[14px] bg-surface px-3.5 py-2.5">
      <Icon size={19} aria-hidden className="shrink-0 text-ink" />
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold">{label}</span>
        <span className="block text-[12.5px] text-muted">{hint}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-ink" />
    </label>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold text-ink" : "text-ink"}`}>{value}</dd>
    </div>
  );
}
