"use client";

import { TIME_SLOTS } from "@/lib/leads";
import { formatMoney, formatRelative, vehicleTitle, type Lead, type LeadStage, type Vehicle, type VehicleStatus } from "./data";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { Skeleton, StageSelect, VehicleStatusBadge, VehicleThumb } from "./ui";

export const TH = "h-10 px-3 text-left text-[11.5px] font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase first:pl-5 last:pr-5";
export const TD = "border-t border-black/[0.05] px-3 py-3 align-middle first:pl-5 last:pr-5";

export function VehiclesTable({
  vehicles,
  now,
  loading,
  caption,
  onStatusChange,
  actions,
  thumbSize = 48,
}: {
  vehicles: Vehicle[];
  /** Thumbnail width in px (Inventory uses 2×). */
  thumbSize?: number;
  now: Date;
  loading?: boolean;
  caption: string;
  /** When provided, the status column becomes an inline selector. */
  onStatusChange?: (id: string, s: VehicleStatus) => void;
  /** When provided, each row gets a "⋯" menu: publish/unpublish, edit, delete. */
  actions?: {
    onEdit: (v: Vehicle) => void;
    onTogglePublished: (v: Vehicle) => void;
    onDelete: (v: Vehicle) => void;
  };
}) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[540px] border-collapse">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>Auto</th>
            <th scope="col" className={`${TH} text-right`}>Precio</th>
            <th scope="col" className={TH}>Estado</th>
            <th scope="col" className={`${TH} text-right`}>Agregado</th>
            {actions && (
              <th scope="col" className={TH}>
                <span className="sr-only">Acciones</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonRows cols={4} />
          ) : (
            vehicles.map((v) => (
              <tr key={v.id} className={`transition-colors duration-150 hover:bg-black/[0.015] ${v.published === false ? "bg-black/[0.012]" : ""}`}>
                <td className={`${TD} w-full max-w-0`}>
                  <div className="flex items-center gap-3">
                    <span className={v.published === false ? "opacity-50" : ""}>
                      <VehicleThumb src={v.images[0] ?? ""} size={thumbSize} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink">
                        {vehicleTitle(v)}
                      </p>
                      <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted tabular-nums">
                        {v.published === false && (
                          <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-black/[0.06] px-1.5 text-[11px] font-semibold text-ink">
                            <EyeOff size={11} aria-hidden /> No publicado
                          </span>
                        )}
                        <span className="truncate">
                          {v.sku} · Stock {v.stock}
                        </span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className={`${TD} text-right text-[14px] font-semibold whitespace-nowrap text-ink tabular-nums`}>{formatMoney(v.price)}</td>
                <td className={TD}>
                  {onStatusChange ? (
                    <select
                      value={v.status}
                      aria-label={`Estado de ${vehicleTitle(v)}`}
                      onChange={(e) => onStatusChange(v.id, e.target.value as VehicleStatus)}
                      className="h-11 cursor-pointer rounded-[10px] bg-surface px-2.5 text-[13px] font-semibold"
                    >
                      <option value="available">En stock</option>
                      <option value="reserved">Últimas unidades</option>
                      <option value="sold">Sin stock</option>
                    </select>
                  ) : (
                    <VehicleStatusBadge status={v.status} />
                  )}
                </td>
                <td className={`${TD} text-right text-[13px] whitespace-nowrap text-muted tabular-nums`}>
                  <time dateTime={v.createdAt.toISOString()}>{formatRelative(v.createdAt, now)}</time>
                </td>
                {actions && (
                  <td className={`${TD} !pl-0`}>
                    <div className="flex items-center justify-end gap-0.5">
                      <IconAction
                        label={v.published === false ? `Publicar ${vehicleTitle(v)}` : `Despublicar ${vehicleTitle(v)}`}
                        tooltip={v.published === false ? "Publicar" : "Despublicar"}
                        onClick={() => actions.onTogglePublished(v)}
                        pressed={v.published !== false}
                      >
                        {v.published === false ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                      </IconAction>
                      <IconAction label={`Editar ${vehicleTitle(v)}`} tooltip="Editar" onClick={() => actions.onEdit(v)}>
                        <Pencil size={17} aria-hidden />
                      </IconAction>
                      <IconAction label={`Eliminar ${vehicleTitle(v)}`} tooltip="Eliminar" onClick={() => actions.onDelete(v)} destructive>
                        <Trash2 size={17} aria-hidden />
                      </IconAction>
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function LeadsTable({
  leads,
  now,
  loading,
  caption,
  onStageChange,
}: {
  leads: Lead[];
  now: Date;
  loading?: boolean;
  caption: string;
  onStageChange: (id: string, s: LeadStage) => void;
}) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[500px] border-collapse">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>Cliente</th>
            <th scope="col" className={TH}>Auto de interés</th>
            <th scope="col" className={TH}>Etapa</th>
            <th scope="col" className={`${TH} text-right`}>Fecha</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonRows cols={4} />
          ) : (
            leads.map((l) => (
              <tr key={l.id} className="transition-colors duration-150 hover:bg-black/[0.015]">
                <td className={TD}>
                  <p className="text-[14px] font-semibold whitespace-nowrap text-ink">{l.customerName}</p>
                  <p className="text-[12.5px] whitespace-nowrap text-muted tabular-nums">{l.phone}</p>
                </td>
                <td className={`${TD} w-full max-w-0`}>
                  <p className="truncate text-[13.5px] text-ink">{l.vehicleTitle}</p>
                  {l.vehiclePrice > 0 && <p className="text-[12.5px] text-muted tabular-nums">{formatMoney(l.vehiclePrice)}</p>}
                </td>
                <td className={TD}>
                  <StageSelect compact stage={l.stage} label={`Etapa de ${l.customerName}`} onChange={(s) => onStageChange(l.id, s)} />
                </td>
                <td className={`${TD} text-right text-[13px] whitespace-nowrap text-muted tabular-nums`}>
                  {l.appointmentDate && l.stage === "visit_scheduled" ? (
                    // Stacked (day / time slot) so long Spanish dates don't widen the column.
                    <time dateTime={l.appointmentDate.toISOString()} className="block leading-tight font-medium text-[#6D28D9]">
                      {l.appointmentDate.toLocaleDateString("es-UY", { weekday: "short", day: "numeric", month: "short" })}
                      <span className="block text-[12px] font-normal">{TIME_SLOTS.find((t) => t.id === l.appointmentSlot)?.label}</span>
                    </time>
                  ) : (
                    <time dateTime={l.createdAt.toISOString()}>{formatRelative(l.createdAt, now)}</time>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function SkeletonRows({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }, (_, c) => (
            <td key={c} className={TD}>
              <Skeleton className={c === 0 ? "h-9 w-40" : "h-4 w-16"} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** 44px icon button with an accessible label and a small hover/focus tooltip. */
function IconAction({
  label,
  tooltip,
  onClick,
  destructive,
  pressed,
  children,
}: {
  label: string;
  tooltip: string;
  onClick: () => void;
  destructive?: boolean;
  /** For the publish toggle: true = currently published */
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={`press group relative grid size-11 place-items-center rounded-[10px] transition-colors duration-150 ${
        destructive ? "text-muted hover:bg-[#D70015]/[0.07] hover:text-[#D70015]" : "text-muted hover:bg-surface hover:text-ink"
      }`}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 scale-[0.97] rounded-[7px] bg-ink px-2 py-1 text-[11.5px] font-medium whitespace-nowrap text-white opacity-0 transition-[opacity,scale] duration-150 group-hover:scale-100 group-hover:opacity-100 group-hover:delay-300 group-focus-visible:scale-100 group-focus-visible:opacity-100"
      >
        {tooltip}
      </span>
    </button>
  );
}
