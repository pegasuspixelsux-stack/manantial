"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, Database, Droplets, Inbox, Loader2, Users, type LucideIcon } from "lucide-react";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { DonutChart } from "./DonutChart";
import { computeMetrics, formatCount } from "./data";
import { useDealer } from "./DealerProvider";
import { LeadsTable } from "./tables";
import { OrdersTrendChart } from "./OrdersTrendChart";
import { OrdersByProduct, OrdersByWeekday, OrdersByZone } from "./ReportBars";
import { Card, CardHeader, Skeleton } from "./ui";

export function Overview() {
  const { vehicles, leads, now, state, error, source, setLeadStage } = useDealer();
  const m = useMemo(() => computeMetrics(vehicles, leads, now), [vehicles, leads, now]);
  const loading = state === "loading";
  const newOrders = useMemo(() => leads.filter((l) => l.stage === "new_lead"), [leads]);
  const [period, setPeriod] = useState<Period>("day");
  // Orders received today / this week (from Monday) / this month, relative to `now`.
  const orders = useMemo(() => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    const week = new Date(day);
    week.setDate(day.getDate() - ((day.getDay() + 6) % 7));
    const month = new Date(day.getFullYear(), day.getMonth(), 1);
    const since = (d: Date) => leads.filter((l) => l.createdAt >= d && l.createdAt <= now).length;
    return { day: since(day), week: since(week), month: since(month) };
  }, [leads, now]);

  if (state === "error") return <ErrorState message={error} />;
  if (state === "ready" && source === "firestore" && vehicles.length === 0 && leads.length === 0) return <EmptyState />;

  return (
    <div className="flex flex-col gap-4">
      {/* A — KPIs */}
      <h2 className="sr-only">Indicadores</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          loading={loading}
          label="Pedidos nuevos"
          value={newOrders.length}
          unit="por atender"
          icon={Inbox}
          tint="blue"
          context="Ver la lista"
          onClick={() => {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            document.getElementById("new-orders-list")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
          }}
        />
        <Kpi
          loading={loading}
          label="Pedidos"
          value={orders[period]}
          unit={PERIOD_UNIT[period]}
          icon={CalendarDays}
          tint="ink"
          footer={<PeriodSwitch value={period} onChange={setPeriod} />}
        />
        <Kpi loading={loading} label="Pedidos en curso" value={m.activeLeads} unit="sin cerrar" icon={Users} tint="amber" context={`${m.upcomingVisits} entregas agendadas`} />
        <Kpi loading={loading} label="Productos" value={m.total} unit="publicaciones" icon={Droplets} tint="green" context={`+${m.addedThisWeek} esta semana`} />
      </div>

      {/* New orders under the KPIs; the "Pedidos nuevos" KPI scrolls here. */}
      <div id="new-orders-list" className="scroll-mt-20">
      <Card className="min-w-0 pb-2">
        <CardHeader id="new-orders" title={`Pedidos nuevos · ${newOrders.length}`} action={<ViewAll href="/dashboard/leads" label="Ver todos los pedidos" />} />
        {!loading && newOrders.length === 0 ? (
          <p className="px-5 pb-6 text-[14px] text-muted">No hay pedidos nuevos por atender.</p>
        ) : (
          <LeadsTable caption="Pedidos nuevos, más recientes primero" leads={newOrders.slice(0, 10)} now={now} loading={loading} onStageChange={(id, s) => void setLeadStage(id, s)} />
        )}
      </Card>
      </div>


    </div>
  );
}

const TINTS = {
  ink: "bg-black/[0.05] text-ink",
  blue: "bg-[#2563EB]/10 text-[#2563EB]",
  green: "bg-[#16A34A]/10 text-[#16A34A]",
  amber: "bg-[#D98C0F]/12 text-[#B87400]",
} as const;


/** /dashboard/reportes: stock status and orders-by-stage charts (moved out of the overview). */
export function Reports() {
  const { vehicles, leads, now, state, error } = useDealer();
  const m = useMemo(() => computeMetrics(vehicles, leads, now), [vehicles, leads, now]);
  // Day buckets and date labels depend on the viewer's time zone (the server renders in UTC), so the
  // charts render in the browser only; a skeleton holds their place until then.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const loading = state === "loading" || !mounted;
  if (state === "error") return <ErrorState message={error} />;
  if (!mounted)
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Card className="p-5">
          <ChartSkeleton />
        </Card>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <Card className="min-w-0 pt-5">
        <OrdersTrendChart leads={leads} now={now} />
      </Card>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader id="chart-zones" title="Zonas con más pedidos · 30 días" />
          <OrdersByZone leads={leads} now={now} />
        </Card>
        <Card className="min-w-0">
          <CardHeader id="chart-products" title="Productos más pedidos · 30 días" />
          <OrdersByProduct leads={leads} now={now} />
        </Card>
        <Card className="min-w-0">
          <CardHeader id="chart-weekday" title="Pedidos por día de la semana · 4 semanas" />
          <OrdersByWeekday leads={leads} now={now} />
        </Card>
        <Card>
          <CardHeader id="chart-stages" title="Pedidos por etapa" action={<ViewAll href="/dashboard/leads" label="Ver pedidos" />} />
          {loading ? (
            <ChartSkeleton />
          ) : (
            <DonutChart
              totalLabel="Pedidos en total"
              summary={m.byStage.map((s) => `Paso ${s.step} ${s.label}: ${s.count}`).join(". ")}
              segments={m.byStage.map((s) => ({
                key: String(s.step),
                label: `${s.step}. ${s.label}`,
                value: s.count,
                color: s.color,
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}

type Period = "day" | "week" | "month";
const PERIOD_UNIT: Record<Period, string> = { day: "hoy", week: "esta semana", month: "este mes" };

/** Hoy · Semana · Mes switch inside the orders KPI. */
function PeriodSwitch({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div role="radiogroup" aria-label="Período" className="mt-4 inline-flex rounded-full bg-surface p-0.5">
      {([
        ["day", "Hoy"],
        ["week", "Semana"],
        ["month", "Mes"],
      ] as const).map(([p, label]) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={value === p}
          onClick={() => onChange(p)}
          className={`h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors duration-150 ${
            value === p ? "bg-[#0F4C81] text-white" : "text-muted hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Kpi({
  label,
  value,
  unit,
  icon: Icon,
  tint,
  context,
  loading,
  footer,
  onClick,
}: {
  label: string;
  value: number;
  unit: string;
  icon: LucideIcon;
  tint: keyof typeof TINTS;
  context?: string;
  loading: boolean;
  /** Replaces the context pill (e.g. a period switch). */
  footer?: ReactNode;
  /** Makes the whole card a button. */
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[13.5px] font-medium text-muted">{label}</h3>
        <span className={`grid size-10 shrink-0 place-items-center rounded-[12px] ${TINTS[tint]}`}>
          <Icon size={19} strokeWidth={2.1} aria-hidden />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-9 w-20" />
      ) : (
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-[34px] leading-none font-bold tracking-[-0.03em] text-ink tabular-nums">{formatCount(value)}</span>
          <span className="text-[13px] text-muted">{unit}</span>
        </p>
      )}
      {footer ?? (
        <p className={`mt-4 inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold tabular-nums ${TINTS[tint]}`}>
          {loading ? "—" : context}
        </p>
      )}
    </>
  );
  if (onClick) {
    return (
      <Card className="p-0 transition-shadow duration-150 hover:shadow-[0_6px_20px_-12px_rgba(11,37,69,0.35)]">
        <button type="button" onClick={onClick} className="press block w-full rounded-[20px] p-5 text-left">
          {body}
        </button>
      </Card>
    );
  }
  return <Card className="p-5">{body}</Card>;
}

function ViewAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="press -mr-2 flex h-11 items-center gap-1 rounded-[10px] px-2 text-[13.5px] font-semibold text-[#2563EB] hover:bg-[#2563EB]/[0.06]"
    >
      Ver todo
      <ArrowRight size={15} strokeWidth={2.25} aria-hidden />
    </Link>
  );
}

function ChartSkeleton() {
  return (
    <div className="flex flex-col items-center gap-6 px-5 pt-2 pb-5 sm:flex-row">
      <Skeleton className="size-[188px] rounded-full" />
      <div className="flex w-full flex-col gap-3">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
      </div>
    </div>
  );
}

function StateCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <Card className="mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface text-ink">
        <Icon size={22} aria-hidden />
      </span>
      <h2 className="t-h2 mt-4">{title}</h2>
      {children}
    </Card>
  );
}

function ErrorState({ message }: { message: string | null }) {
  return (
    <StateCard icon={AlertTriangle} title="No se pudieron cargar los datos del panel">
      <p className="mt-1 text-[14px] text-muted">{message ?? "Revisá tu conexión y las reglas de Firestore."}</p>
      <button type="button" onClick={() => location.reload()} className="press mt-5 h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white">
        Reintentar
      </button>
    </StateCard>
  );
}

export function EmptyState() {
  const { seedSampleData } = useDealer();
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");
  return (
    <StateCard icon={Database} title="Todavía no hay productos ni pedidos">
      <p className="mt-1 max-w-sm text-[14px] text-muted">
        Las colecciones <code className="text-ink">vehicles</code> y <code className="text-ink">leads</code> de Firestore están vacías.
        Cargá datos de ejemplo para explorar el panel: solo se escriben en colecciones vacías.
      </p>
      <button
        type="button"
        disabled={status === "busy"}
        onClick={async () => {
          setStatus("busy");
          try {
            await seedSampleData();
            setStatus("idle");
          } catch {
            setStatus("error");
          }
        }}
        className="press mt-5 flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-70"
      >
        {status === "busy" && <Loader2 size={16} className="animate-spin" aria-hidden />}
        Cargar datos de ejemplo
      </button>
      {status === "error" && <p role="alert" className="mt-3 text-[13px] text-[#D70015]">No se pudieron cargar los datos. Revisá las reglas de Firestore.</p>}
    </StateCard>
  );
}
