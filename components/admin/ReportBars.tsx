"use client";

import { useMemo } from "react";
import type { Lead } from "./data";

const BAR = "#1A65A8"; // same validated single hue as the orders line
const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const WEEKDAYS_LONG = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** Leads created in the last `days` days up to `now`. */
function inLastDays(leads: Lead[], now: Date, days: number) {
  const from = startOfDay(now);
  from.setDate(from.getDate() - (days - 1));
  return leads.filter((l) => l.createdAt >= from && l.createdAt <= now);
}

/**
 * Ranked horizontal bars, last 30 days (zones, products…). HTML list, so it reads as data without
 * hover; the value and share sit at each bar's tip.
 */
function RankedBars({ leads, now, keyOf, label, labelWidth = 96 }: { leads: Lead[]; now: Date; keyOf: (l: Lead) => string; label: string; labelWidth?: number }) {
  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of inLastDays(leads, now, 30)) {
      const k = keyOf(l);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return [...counts.entries()].map(([key, value]) => ({ key, value })).sort((a, b) => b.value - a.value);
  }, [leads, now, keyOf]);
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);

  if (rows.length === 0) return <p className="px-5 pb-6 text-[14px] text-muted">Todavía no hay pedidos en los últimos 30 días.</p>;
  return (
    <ol className="flex flex-col gap-3 px-5 pb-5" aria-label={`${label}, últimos 30 días. Total: ${total}.`}>
      {rows.map((r, i) => (
        <li key={r.key} className="grid items-center gap-3" style={{ gridTemplateColumns: `${labelWidth}px 1fr` }}>
          <span className="truncate text-[13.5px] font-medium text-ink" title={r.key}>
            <span className="mr-1.5 text-muted tabular-nums">{i + 1}.</span>
            {r.key}
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-5 rounded-r-[4px]" style={{ width: `${(r.value / max) * 78}%`, background: BAR, minWidth: r.value ? 4 : 0 }} />
            <span className="text-[13px] font-semibold whitespace-nowrap text-ink tabular-nums">
              {r.value}
              <span className="ml-1 font-normal text-muted">({Math.round((r.value / total) * 100)} %)</span>
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const zoneOf = (l: Lead) => (l.dealerName || "Sin zona").replace(/^Manantial\s+/, "");
/** Short product label: "Agua mineral sin gas 600 ml" -> "600 ml", "… · Bidón 20 L" -> "Bidón 20 L". */
const productOf = (l: Lead) => {
  const t = l.vehicleTitle || "Sin producto";
  const tail = t.split("·").pop()!.trim();
  return tail !== t ? tail : t.replace(/^Agua mineral (sin gas|con gas|baja en sodio)\s*/i, "") || t;
};

/** "Zonas con más pedidos". */
export function OrdersByZone({ leads, now }: { leads: Lead[]; now: Date }) {
  return <RankedBars leads={leads} now={now} keyOf={zoneOf} label="Pedidos por zona" />;
}

/** "Productos más pedidos". */
export function OrdersByProduct({ leads, now }: { leads: Lead[]; now: Date }) {
  return <RankedBars leads={leads} now={now} keyOf={productOf} label="Pedidos por producto" labelWidth={110} />;
}

/**
 * "Pedidos por día de la semana": columns Mon–Sun over the last 4 full weeks (28 days, so every
 * weekday is counted 4 times). Value on each cap; the busiest day is called out in text.
 */
export function OrdersByWeekday({ leads, now }: { leads: Lead[]; now: Date }) {
  const values = useMemo(() => {
    const v = [0, 0, 0, 0, 0, 0, 0];
    for (const l of inLastDays(leads, now, 28)) v[(l.createdAt.getDay() + 6) % 7]++;
    return v;
  }, [leads, now]);
  const max = Math.max(1, ...values);
  const best = values.indexOf(Math.max(...values));
  const total = values.reduce((s, x) => s + x, 0);

  return (
    <div className="px-5 pb-5">
      <p className="text-[13px] text-muted">
        {total === 0 ? (
          "Todavía no hay pedidos en las últimas 4 semanas."
        ) : (
          <>
            El día con más pedidos es el <strong className="font-semibold text-ink">{WEEKDAYS_LONG[best]}</strong> ({values[best]}).
          </>
        )}
      </p>
      <ol className="mt-4 grid h-[180px] grid-cols-7 items-end gap-2" aria-label="Pedidos por día de la semana, últimas 4 semanas">
        {values.map((v, i) => (
          <li key={i} className="flex h-full flex-col items-center justify-end gap-1" aria-label={`${WEEKDAYS_LONG[i]}: ${v} pedidos`}>
            <span className="text-[12px] font-semibold text-ink tabular-nums" aria-hidden>
              {v}
            </span>
            <span
              aria-hidden
              className="w-full max-w-[24px] rounded-t-[4px]"
              style={{ height: `${(v / max) * 130}px`, minHeight: v ? 4 : 0, background: BAR }}
            />
            <span className="mt-1 text-[12px] text-muted" aria-hidden>
              {WEEKDAYS[i]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
