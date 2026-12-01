"use client";

import Link from "next/link";
import { MapPin, Truck, UserPlus } from "lucide-react";
import { useMemo } from "react";
import { formatAppointment, isClosed, STAGE_STEP, type Lead, type TeamUser } from "./data";
import { useDealer } from "./DealerProvider";
import { Avatar, Card, CardHeader, StageBadge } from "./ui";

const zoneOf = (l: Lead) => (l.dealerName || "Sin zona").replace(/^Manantial\s+/, "");
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Order of rows in a driver's list: on the way first, then to deliver (by date), then done. */
const rank = (l: Lead) => (STAGE_STEP[l.stage] === 3 ? 0 : STAGE_STEP[l.stage] === 2 ? 1 : 2);
const byWhen = (a: Lead, b: Lead) => (a.appointmentDate?.getTime() ?? a.createdAt.getTime()) - (b.appointmentDate?.getTime() ?? b.createdAt.getTime());

/**
 * /dashboard/repartidores: one card per driver (team users with the "driver" role) with the
 * deliveries assigned to them and each one's status, plus confirmed orders still unassigned.
 */
export function DriversPage() {
  const { leads, users, now, state, setLeadStage, assignDriver } = useDealer();
  const drivers = useMemo(() => users.filter((u) => u.role === "driver"), [users]);

  const { byDriver, unassigned } = useMemo(() => {
    const map = new Map<string, Lead[]>(drivers.map((d) => [d.id, []]));
    const open: Lead[] = [];
    for (const l of leads) {
      if (l.stage === "new_lead" || l.stage === "closed_lost") continue;
      if (l.driverId && map.has(l.driverId)) {
        // Completed orders only show for today, so each list stays about today's work.
        if (isClosed(l.stage) && !sameDay(l.updatedAt, now)) continue;
        map.get(l.driverId)!.push(l);
      } else if (!isClosed(l.stage)) open.push(l);
    }
    for (const list of map.values()) list.sort((a, b) => rank(a) - rank(b) || byWhen(a, b));
    open.sort(byWhen);
    return { byDriver: map, unassigned: open };
  }, [leads, drivers, now]);

  if (state === "loading") return <Card className="p-6 text-[14px] text-muted">Cargando repartidores…</Card>;

  return (
    <div className="flex flex-col gap-4">
      {drivers.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-surface text-ink">
            <Truck size={22} aria-hidden />
          </span>
          <h2 className="mt-3 text-[17px] font-semibold">Todavía no hay repartidores</h2>
          <p className="mt-1 max-w-[340px] text-[14px] text-muted">Invitá a tu equipo de reparto desde Usuarios con el rol “Repartidor”.</p>
          <Link href="/dashboard/users" className="press mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-semibold text-white">
            <UserPlus size={16} aria-hidden /> Ir a Usuarios
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {drivers.map((d) => (
            <DriverCard
              key={d.id}
              driver={d}
              drivers={drivers}
              deliveries={byDriver.get(d.id) ?? []}
              onAdvance={(id) => void setLeadStage(id, "closed_won")}
              onStart={(id) => void setLeadStage(id, "visited")}
              onAssign={(id, to) => void assignDriver(id, to)}
            />
          ))}
        </div>
      )}

      <Card className="min-w-0 pb-2">
        <CardHeader id="unassigned" title={`Sin asignar · ${unassigned.length}`} />
        {unassigned.length === 0 ? (
          <p className="px-5 pb-6 text-[14px] text-muted">Todos los pedidos confirmados tienen repartidor.</p>
        ) : (
          <ul>
            {unassigned.map((l) => (
              <DeliveryRow key={l.id} lead={l}>
                {drivers.length > 0 && <DriverSelect lead={l} drivers={drivers} onAssign={(id, to) => void assignDriver(id, to)} />}
              </DeliveryRow>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function DriverCard({
  driver,
  drivers,
  deliveries,
  onStart,
  onAdvance,
  onAssign,
}: {
  driver: TeamUser;
  drivers: TeamUser[];
  deliveries: Lead[];
  onStart: (id: string) => void;
  onAdvance: (id: string) => void;
  onAssign: (id: string, driverId: string | null) => void;
}) {
  const toDeliver = deliveries.filter((l) => STAGE_STEP[l.stage] === 2).length;
  const onTheWay = deliveries.filter((l) => STAGE_STEP[l.stage] === 3).length;
  const doneToday = deliveries.filter((l) => l.stage === "closed_won").length;

  return (
    <Card className="min-w-0 pb-2">
      <div className="flex items-center gap-3 px-5 pt-5">
        <Avatar name={driver.name} src={driver.photoUrl} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16px] font-semibold text-ink">{driver.name}</h2>
          <p className="text-[12.5px] text-muted">{deliveries.length === 1 ? "1 entrega asignada" : `${deliveries.length} entregas asignadas`}</p>
        </div>
      </div>
      {/* Status counts: text + number, never color alone */}
      <dl className="mt-3 grid grid-cols-3 gap-2 px-5">
        {[
          ["Por entregar", toDeliver, "bg-[#2563EB]/10 text-[#1D4ED8]"],
          ["En camino", onTheWay, "bg-[#0891B2]/10 text-[#0E7490]"],
          ["Hechas hoy", doneToday, "bg-[#16A34A]/10 text-[#15803D]"],
        ].map(([label, n, tone]) => (
          <div key={label as string} className={`rounded-[12px] px-3 py-2 ${tone}`}>
            <dd className="text-[20px] leading-none font-bold tabular-nums">{n}</dd>
            <dt className="mt-1 text-[11.5px] font-semibold">{label}</dt>
          </div>
        ))}
      </dl>
      {deliveries.length === 0 ? (
        <p className="px-5 pt-4 pb-4 text-[14px] text-muted">Sin entregas asignadas.</p>
      ) : (
        <ul className="mt-3">
          {deliveries.map((l) => (
            <DeliveryRow key={l.id} lead={l}>
              {STAGE_STEP[l.stage] === 2 && (
                <button type="button" onClick={() => onStart(l.id)} className="press h-11 shrink-0 rounded-full bg-surface px-3.5 text-[13px] font-semibold hover:bg-black/[0.06]">
                  Salió
                </button>
              )}
              {STAGE_STEP[l.stage] === 3 && (
                <button type="button" onClick={() => onAdvance(l.id)} className="press h-11 shrink-0 rounded-full bg-ink px-3.5 text-[13px] font-semibold text-white">
                  Entregado
                </button>
              )}
              {l.stage !== "closed_won" && <DriverSelect lead={l} drivers={drivers} onAssign={onAssign} />}
            </DeliveryRow>
          ))}
        </ul>
      )}
    </Card>
  );
}

function DeliveryRow({ lead, children }: { lead: Lead; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-black/[0.05] px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-ink">{lead.customerName}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-muted">
          <span className="truncate">{lead.vehicleTitle}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-0.5">
            <MapPin size={12} aria-hidden /> {zoneOf(lead)}
          </span>
          {lead.appointmentDate && (
            <>
              <span aria-hidden>·</span>
              <span className="tabular-nums">{formatAppointment(lead.appointmentDate, lead.appointmentSlot)}</span>
            </>
          )}
        </p>
      </div>
      <StageBadge stage={lead.stage} />
      <div className="flex items-center gap-2">{children}</div>
    </li>
  );
}

function DriverSelect({ lead, drivers, onAssign }: { lead: Lead; drivers: TeamUser[]; onAssign: (id: string, driverId: string | null) => void }) {
  return (
    <select
      value={lead.driverId ?? ""}
      onChange={(e) => onAssign(lead.id, e.target.value || null)}
      aria-label={`Repartidor de ${lead.customerName}`}
      className="h-11 max-w-[170px] cursor-pointer rounded-full bg-surface px-3 text-[13px] font-semibold text-ink"
    >
      <option value="">{lead.driverId ? "Quitar asignación" : "Asignar repartidor…"}</option>
      {drivers.map((d) => (
        <option key={d.id} value={d.id}>
          {d.name}
        </option>
      ))}
    </select>
  );
}
