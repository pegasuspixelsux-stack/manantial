"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight, CalendarClock, Check, KanbanSquare, List, Loader2, Mail, MessageSquareText, Phone, Search, StickyNote, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  formatAppointment,
  formatMoney,
  formatRelative,
  nextStage,
  PIPELINE_COLUMNS,
  STAGE_LABEL,
  STAGE_STEP,
  type Lead,
  type LeadStage,
} from "./data";
import { useDealer } from "./DealerProvider";
import { TD, TH } from "./tables";
import { Card, StageSelect, VehicleThumb } from "./ui";

const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;
type View = "board" | "list";

export function LeadsPipeline() {
  const { leads, now, state, setLeadStage } = useDealer();
  const [view, setView] = useState<View>("board");
  const [query, setQuery] = useState("");
  const [stepFilter, setStepFilter] = useState<number | "all">("all");
  const [countryFilter, setCountryFilter] = useState<"all" | "Uruguay" | "Argentina">("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      (l) =>
        (!q || [l.customerName, l.phone, l.email, l.vehicleTitle].some((s) => s.toLowerCase().includes(q))) &&
        (stepFilter === "all" || STAGE_STEP[l.stage] === stepFilter) &&
        (countryFilter === "all" || l.country === countryFilter),
    );
  }, [leads, query, stepFilter, countryFilter]);

  const open = leads.find((l) => l.id === openId) ?? null;
  const advance = (l: Lead) => {
    const n = nextStage(l.stage);
    if (n) void setLeadStage(l.id, n);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="radiogroup" aria-label="Vista" className="inline-grid w-fit grid-cols-2 rounded-[12px] border border-black/[0.06] bg-white p-1">
          {(
            [
              ["board", "Tablero", KanbanSquare],
              ["list", "Lista", List],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => setView(id)}
              className="relative flex h-11 items-center justify-center gap-2 rounded-[9px] px-4 text-[14px] font-semibold"
            >
              {view === id && <motion.span layoutId="pipeline-view" aria-hidden className="absolute inset-0 rounded-[9px] bg-ink" transition={SPRING} />}
              <Icon size={16} aria-hidden className={`relative ${view === id ? "text-white" : "text-muted"}`} />
              <span className={`relative transition-colors duration-150 ${view === id ? "text-white" : "text-ink"}`}>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="relative flex h-[46px] min-w-0 flex-1 items-center rounded-[12px] border border-black/[0.06] bg-white focus-within:shadow-[0_0_0_2px_rgba(0,102,204,0.55)] sm:w-64 sm:flex-none">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar consultas…"
              aria-label="Buscar pedidos por nombre, teléfono, email o producto"
              className="h-full w-full min-w-0 bg-transparent pr-3 pl-9 text-[15px] outline-none placeholder:text-muted focus-visible:outline-none"
            />
          </label>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value as typeof countryFilter)}
            aria-label="Filtrar por país"
            className="h-11 rounded-[12px] border border-black/[0.06] bg-white px-3 text-[14px] font-medium"
          >
            <option value="all">Todos los países</option>
            <option value="Uruguay">Uruguay</option>
            <option value="Argentina">Argentina</option>
          </select>
          {view === "list" && (
            <select
              value={stepFilter}
              onChange={(e) => setStepFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
              aria-label="Filtrar por etapa"
              className="h-11 rounded-[12px] border border-black/[0.06] bg-white px-3 text-[14px] font-medium"
            >
              <option value="all">Todas las etapas</option>
              {PIPELINE_COLUMNS.map((c) => (
                <option key={c.step} value={c.step}>
                  {c.step}. {c.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {state === "loading" ? (
        <Card className="p-8 text-center text-[14px] text-muted">Cargando consultas…</Card>
      ) : view === "board" ? (
        <Board leads={filtered} now={now} onOpen={setOpenId} onAdvance={advance} />
      ) : (
        <ListView leads={filtered} now={now} onOpen={setOpenId} onStage={(id, s) => void setLeadStage(id, s)} />
      )}

      <AnimatePresence>{open && <LeadDialog key={open.id} lead={open} onClose={() => setOpenId(null)} />}</AnimatePresence>
    </div>
  );
}

// ── Board ───────────────────────────────────────────────────────────────────
function Board({ leads, now, onOpen, onAdvance }: { leads: Lead[]; now: Date; onOpen: (id: string) => void; onAdvance: (l: Lead) => void }) {
  return (
    <LayoutGroup>
      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <h2 className="sr-only">Tablero por etapa</h2>
        <ol className="grid auto-cols-[minmax(272px,1fr)] grid-flow-col gap-3" aria-label="Embudo de ventas">
          {PIPELINE_COLUMNS.map((col) => {
            const items = leads.filter((l) => col.stages.includes(l.stage));
            return (
              <li key={col.step} className="flex min-w-0 flex-col rounded-[18px] bg-black/[0.03] p-2">
                <div className="flex h-11 items-center gap-2 px-2">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: col.color }} />
                  <h3 className="text-[13.5px] font-semibold text-ink">
                    <span className="text-muted tabular-nums">{col.step}.</span> {col.label}
                  </h3>
                  <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-muted tabular-nums">{items.length}</span>
                </div>
                <ul className="flex max-h-[calc(100dvh-260px)] min-h-24 flex-col gap-2 overflow-y-auto p-0.5">
                  <AnimatePresence initial={false} mode="popLayout">
                    {items.map((l) => (
                      <motion.li
                        key={l.id}
                        layout
                        layoutId={`lead-${l.id}`}
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={SPRING}
                      >
                        <LeadCard lead={l} now={now} onOpen={() => onOpen(l.id)} onAdvance={() => onAdvance(l)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {items.length === 0 && <li className="px-2 py-6 text-center text-[13px] text-muted">Sin consultas</li>}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
    </LayoutGroup>
  );
}

function LeadCard({ lead: l, now, onOpen, onAdvance }: { lead: Lead; now: Date; onOpen: () => void; onAdvance: () => void }) {
  const next = nextStage(l.stage);
  return (
    <div className="rounded-[14px] border border-black/[0.06] bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <button type="button" onClick={onOpen} className="press block min-h-11 w-full rounded-[10px] text-left" aria-label={`Abrir consulta de ${l.customerName}`}>
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-[14px] font-semibold text-ink">{l.customerName}</p>
          <span className="shrink-0 text-[12px] text-muted tabular-nums">{formatRelative(l.createdAt, now)}</span>
        </div>
        <p className="mt-0.5 truncate text-[12.5px] text-muted">
          {l.vehicleTitle}{l.vehiclePrice > 0 && <> · <span className="tabular-nums">{formatMoney(l.vehiclePrice)}</span></>}
        </p>
        {l.appointmentDate && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/10 px-2 py-0.5 text-[12px] font-medium text-[#6D28D9] tabular-nums">
            <CalendarClock size={12} aria-hidden />
            {formatAppointment(l.appointmentDate, l.appointmentSlot)}
          </p>
        )}
        {l.stage === "closed_won" && <p className="mt-2 text-[12px] font-semibold text-[#15803D]">Vendido</p>}
        {l.stage === "closed_lost" && <p className="mt-2 text-[12px] font-semibold text-muted">Perdido</p>}
        {l.notes && (
          <p className="mt-2 flex gap-1.5 text-[12.5px] text-muted">
            <StickyNote size={13} aria-hidden className="mt-0.5 shrink-0" />
            <span className="line-clamp-2">{l.notes}</span>
          </p>
        )}
      </button>
      {next && (
        <button
          type="button"
          onClick={onAdvance}
          className="press mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] bg-surface text-[13px] font-semibold text-ink hover:bg-black/[0.06]"
        >
          Pasar a {STAGE_LABEL[next]}
          <ArrowRight size={14} strokeWidth={2.5} aria-hidden />
        </button>
      )}
    </div>
  );
}

// ── List ────────────────────────────────────────────────────────────────────
function ListView({ leads, now, onOpen, onStage }: { leads: Lead[]; now: Date; onOpen: (id: string) => void; onStage: (id: string, s: LeadStage) => void }) {
  return (
    <Card className="min-w-0 pb-2">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse">
          <caption className="sr-only">Consultas</caption>
          <thead>
            <tr>
              <th scope="col" className={TH}>Cliente</th>
              <th scope="col" className={TH}>Auto de interés</th>
              <th scope="col" className={TH}>Etapa</th>
              <th scope="col" className={TH}>Visita</th>
              <th scope="col" className={`${TH} text-right`}>Actualizada</th>
              <th scope="col" className={TH}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id} className="hover:bg-black/[0.015]">
                <td className={TD}>
                  <p className="text-[14px] font-semibold whitespace-nowrap">{l.customerName}</p>
                  <p className="text-[12.5px] whitespace-nowrap text-muted tabular-nums">{l.phone}</p>
                </td>
                <td className={`${TD} w-full max-w-0`}>
                  <p className="truncate text-[13.5px]">{l.vehicleTitle}</p>
                  {l.vehiclePrice > 0 && <p className="text-[12.5px] text-muted tabular-nums">{formatMoney(l.vehiclePrice)}</p>}
                </td>
                <td className={TD}>
                  <StageSelect stage={l.stage} label={`Etapa de ${l.customerName}`} onChange={(s) => onStage(l.id, s)} />
                </td>
                <td className={`${TD} text-[13px] whitespace-nowrap tabular-nums`}>
                  {l.appointmentDate ? formatAppointment(l.appointmentDate, l.appointmentSlot) : <span className="text-muted">—</span>}
                </td>
                <td className={`${TD} text-right text-[13px] whitespace-nowrap text-muted tabular-nums`}>{formatRelative(l.updatedAt, now)}</td>
                <td className={TD}>
                  <button
                    type="button"
                    onClick={() => onOpen(l.id)}
                    aria-label={`Notas y detalles de ${l.customerName}`}
                    className="press grid size-11 place-items-center rounded-[10px] text-muted hover:bg-surface hover:text-ink"
                  >
                    <MessageSquareText size={18} aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.length === 0 && <p className="border-t border-black/[0.05] px-5 py-8 text-center text-[14px] text-muted">Ninguna consulta coincide con estos filtros.</p>}
      </div>
    </Card>
  );
}

// ── Lead dialog (details, stage, notes) ────────────────────────────────────
function LeadDialog({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { setLeadStage, setLeadNotes, now } = useDealer();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [notes, setNotes] = useState(lead.notes);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const next = nextStage(lead.stage);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      prev?.focus?.();
    };
  }, [onClose]);

  async function saveNotes() {
    setSaving("saving");
    await setLeadNotes(lead.id, notes.trim());
    setSaving("saved");
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end p-0 sm:place-items-center sm:p-4">
      <motion.div aria-hidden className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16, transition: { duration: 0.15 } }}
        transition={SPRING}
        className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl outline-none sm:rounded-[24px]"
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] py-2 pr-2 pl-5">
          <h2 id={titleId} className="truncate text-[17px] font-semibold tracking-[-0.015em]">{lead.customerName}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="press grid size-11 place-items-center rounded-full text-muted hover:bg-surface">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${lead.phone.replace(/\s/g, "")}`} className="press flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-medium tabular-nums">
              <Phone size={16} aria-hidden /> {lead.phone}
            </a>
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="press flex h-11 min-w-0 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-medium">
                <Mail size={16} aria-hidden /> <span className="truncate">{lead.email}</span>
              </a>
            )}
          </div>

          <div className="flex items-center gap-3 rounded-[14px] border border-black/[0.06] p-3">
            <VehicleThumb src={lead.vehicleImage} size={64} />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold">{lead.vehicleTitle}</p>
              {lead.vehiclePrice > 0 && <p className="text-[13px] text-muted tabular-nums">{formatMoney(lead.vehiclePrice)}</p>}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-[13.5px]">
            <div>
              <dt className="text-muted">Visita</dt>
              <dd className="font-medium tabular-nums">{lead.appointmentDate ? formatAppointment(lead.appointmentDate, lead.appointmentSlot) : "Sin agendar"}</dd>
            </div>
            <div>
              <dt className="text-muted">Recibida</dt>
              <dd className="font-medium tabular-nums">{formatRelative(lead.createdAt, now)}</dd>
            </div>
            <div>
              <dt className="text-muted">Concesionario</dt>
              <dd className="font-medium">{lead.dealerName || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">País</dt>
              <dd className="font-medium">{lead.country || "—"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted">Página de entrada</dt>
              <dd className="truncate font-mono text-[12.5px]" title={lead.landingPath}>
                {lead.landingPath || "—"}
                {lead.sourcePath && lead.sourcePath !== lead.landingPath && <span className="text-muted"> → {lead.sourcePath}</span>}
              </dd>
            </div>
            {lead.message && (
              <div className="col-span-2">
                <dt className="text-muted">Mensaje del cliente</dt>
                <dd className="mt-0.5">{lead.message}</dd>
              </div>
            )}
          </dl>

          <div>
            <p className="mb-1 text-[13px] font-semibold">Etapa</p>
            <div className="flex flex-wrap items-center gap-2">
              <StageSelect stage={lead.stage} label="Etapa" onChange={(s) => void setLeadStage(lead.id, s)} />
              {next && (
                <button
                  type="button"
                  onClick={() => void setLeadStage(lead.id, next)}
                  className="press flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-white"
                >
                  Pasar a {STAGE_LABEL[next]} <ArrowRight size={14} strokeWidth={2.5} aria-hidden />
                </button>
              )}
            </div>
            {lead.stage === "negotiation" && <p className="mt-1.5 text-[12.5px] text-muted">Cerrar como “Vendido” marca el auto como vendido en el inventario.</p>}
          </div>

          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Notas de seguimiento
            <textarea
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setSaving("idle");
              }}
              rows={4}
              placeholder="Lo llamé, le interesa financiar…"
              className="resize-none rounded-[12px] bg-surface p-3 text-[15px] font-normal outline-none focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-black/[0.06] p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] sm:pb-4">
          {saving === "saved" && (
            <span role="status" className="flex items-center gap-1 text-[13px] font-medium text-[#15803D]">
              <Check size={15} aria-hidden /> Guardado
            </span>
          )}
          <button
            type="button"
            onClick={saveNotes}
            disabled={saving === "saving" || notes.trim() === lead.notes}
            className="press flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:bg-[#C7C7CC]"
          >
            {saving === "saving" && <Loader2 size={16} className="animate-spin" aria-hidden />}
            Guardar notas
          </button>
        </div>
      </motion.div>
    </div>
  );
}
