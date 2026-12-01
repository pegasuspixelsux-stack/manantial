"use client";

import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Lead } from "./data";

const LINE = "#1A65A8"; // validated: inside the lightness band, >= 3:1 on white
const GRID = "#E6ECF2";
const DAYS = 30;
const H = 220;
const PAD = { top: 16, right: 40, bottom: 28, left: 32 };

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const fmtDay = (d: Date) => d.toLocaleDateString("es-UY", { day: "numeric", month: "short" });
const fmtLong = (d: Date) => d.toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" });

/** Nice round y-axis maximum and ~4 ticks. */
function ticksFor(max: number) {
  const top = Math.max(4, Math.ceil(max / 4) * 4);
  return { top, ticks: [0, top / 4, top / 2, (3 * top) / 4, top] };
}

/**
 * Orders per day (last 30 days) as a single 2px line, with the last-7-days total and its change vs
 * the previous 7 days as the headline. Crosshair + tooltip on hover/focus, table view for everyone.
 */
export function OrdersTrendChart({ leads, now }: { leads: Lead[]; now: Date }) {
  const titleId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const series = useMemo(() => {
    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    const days = Array.from({ length: DAYS }, (_, i) => {
      const d = new Date(end);
      d.setDate(end.getDate() - (DAYS - 1 - i));
      return d;
    });
    const counts = new Map(days.map((d) => [dayKey(d), 0]));
    for (const l of leads) {
      const k = dayKey(l.createdAt);
      if (counts.has(k) && l.createdAt <= now) counts.set(k, counts.get(k)! + 1);
    }
    return days.map((d) => ({ date: d, value: counts.get(dayKey(d)) ?? 0 }));
  }, [leads, now]);

  const last7 = series.slice(-7).reduce((s, p) => s + p.value, 0);
  const prev7 = series.slice(-14, -7).reduce((s, p) => s + p.value, 0);
  const change = prev7 === 0 ? null : (last7 - prev7) / prev7;
  const trend = change === null ? (last7 > 0 ? "up" : "flat") : change > 0.005 ? "up" : change < -0.005 ? "down" : "flat";

  const { top, ticks } = ticksFor(Math.max(...series.map((p) => p.value)));
  const innerW = width - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (DAYS - 1)) * innerW;
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const path = series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
  const area = `${path}L${x(DAYS - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
  const lastIdx = DAYS - 1;
  const xLabelEvery = width < 480 ? 10 : 7;

  function indexAt(clientX: number) {
    const svg = wrapRef.current?.querySelector("svg");
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * width;
    return Math.min(DAYS - 1, Math.max(0, Math.round(((px - PAD.left) / innerW) * (DAYS - 1))));
  }

  const active = hover ?? null;
  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : ArrowRight;
  const trendText =
    change === null
      ? "sin datos de la semana anterior"
      : `${change > 0 ? "+" : ""}${Math.round(change * 100)} % vs. los 7 días anteriores (${prev7})`;

  return (
    <figure aria-labelledby={titleId} className="px-5 pb-5">
      {/* Headline: the number to read first, with the direction spelled out (never color alone) */}
      <figcaption className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p id={titleId} className="text-[13.5px] font-medium text-muted">
            Pedidos por día · últimos 30 días
          </p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-[34px] leading-none font-bold tracking-[-0.03em] text-ink tabular-nums">{last7}</span>
            <span className="text-[13px] text-muted">en los últimos 7 días</span>
          </p>
        </div>
        <p
          className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-semibold tabular-nums ${
            trend === "up" ? "bg-[#16A34A]/10 text-[#15803D]" : trend === "down" ? "bg-[#D70015]/[0.08] text-[#B00012]" : "bg-surface text-muted"
          }`}
        >
          <TrendIcon size={15} strokeWidth={2.5} aria-hidden />
          {trend === "up" ? "Sube" : trend === "down" ? "Baja" : "Estable"} · {trendText}
        </p>
      </figcaption>

      <div ref={wrapRef} className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${H}`}
          width="100%"
          height={H}
          role="img"
          aria-label={`Pedidos por día en los últimos 30 días. Últimos 7 días: ${last7}, ${trendText}.`}
          tabIndex={0}
          className="block touch-pan-y outline-none focus-visible:rounded-[12px] focus-visible:ring-2 focus-visible:ring-[#0066cc]/55"
          onPointerMove={(e) => setHover(indexAt(e.clientX))}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(lastIdx)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setHover((h) => Math.max(0, (h ?? lastIdx) - 1));
            if (e.key === "ArrowRight") setHover((h) => Math.min(lastIdx, (h ?? lastIdx) + 1));
          }}
        >
          {/* Recessive hairline grid + y labels (one axis) */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                {t}
              </text>
            </g>
          ))}
          {series.map((p, i) =>
            i % xLabelEvery === (DAYS - 1) % xLabelEvery ? (
              <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-muted text-[11px]">
                {fmtDay(p.date)}
              </text>
            ) : null,
          )}

          <path d={area} fill={LINE} opacity={0.08} />
          <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {/* Direct label at the line end (today) */}
          <circle cx={x(lastIdx)} cy={y(series[lastIdx].value)} r={4} fill={LINE} stroke="#fff" strokeWidth={2} />
          <text x={x(lastIdx) + 8} y={y(series[lastIdx].value)} dy="0.32em" className="fill-ink text-[12px] font-semibold tabular-nums">
            {series[lastIdx].value}
          </text>

          {/* Crosshair */}
          {active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + innerH} stroke="#9AA9B8" strokeWidth={1} />
              <circle cx={x(active)} cy={y(series[active].value)} r={5} fill={LINE} stroke="#fff" strokeWidth={2} />
            </g>
          )}
        </svg>

        {active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-[10px] bg-white px-3 py-2 text-[12.5px] whitespace-nowrap shadow-[0_6px_20px_-8px_rgba(11,37,69,0.35)] ring-1 ring-[#DCE7F2]"
            style={{ left: `${Math.min(Math.max((x(active) / width) * 100, 12), 88)}%` }}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: LINE }} />
              <strong className="text-[14px] text-ink tabular-nums">{series[active].value}</strong>
              <span className="text-muted">{series[active].value === 1 ? "pedido" : "pedidos"}</span>
            </span>
            <span className="mt-0.5 block text-muted first-letter:uppercase">{fmtLong(series[active].date)}</span>
          </div>
        )}
      </div>

      {/* Table view: every value reachable without hover */}
      <details className="mt-3 text-[13px]">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent">Ver tabla</summary>
        <table className="mt-2 w-full max-w-[360px] text-left tabular-nums">
          <thead>
            <tr className="text-muted">
              <th className="py-1 font-medium">Día</th>
              <th className="py-1 text-right font-medium">Pedidos</th>
            </tr>
          </thead>
          <tbody>
            {[...series].reverse().map((p) => (
              <tr key={p.date.toISOString()} className="border-t border-black/[0.05]">
                <td className="py-1.5 first-letter:uppercase">{fmtLong(p.date)}</td>
                <td className="py-1.5 text-right font-semibold text-ink">{p.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
