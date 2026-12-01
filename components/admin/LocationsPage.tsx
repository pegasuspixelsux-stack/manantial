"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Clock, ExternalLink, Loader2, MapPin, Pencil, Phone, Plus, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { addLocation, removeLocation, updateLocation, useLocations, type DealerLocation } from "@/lib/locations";
import { isFirebaseConfigured } from "@/lib/firebase";
import { COUNTRIES, type CountryName } from "@/lib/countries";
import { useDealer } from "./DealerProvider";
import { Card } from "./ui";

const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

export function LocationsPage() {
  const { locations, loading } = useLocations();
  const { vehicles, leads } = useDealer();
  const [editing, setEditing] = useState<DealerLocation | "new" | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="t-h2">
            Showrooms <span className="text-muted tabular-nums">· {locations.length}</span>
          </h2>
          <p className="text-[13.5px] text-muted">Aparecen en el selector de ubicación, arriba a la izquierda de la tienda.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/" target="_blank" className="press flex h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-ink hover:bg-black/[0.04]">
            Ver en la tienda <ExternalLink size={15} aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="press flex h-11 items-center gap-1.5 rounded-full bg-ink pr-4 pl-3.5 text-[14px] font-semibold text-white"
          >
            <Plus size={17} strokeWidth={2.5} aria-hidden />
            Agregar ubicación
          </button>
        </div>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-[14px] text-muted">Cargando ubicaciones…</Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {locations.map((loc) => {
            const cars = vehicles.filter((v) => v.location === loc.name);
            const forSale = cars.filter((v) => v.status !== "sold").length;
            const sold = cars.length - forSale;
            const carIds = new Set(cars.map((c) => c.id));
            const locLeads = leads.filter((l) => carIds.has(l.vehicleId));
            const visits = locLeads.filter((l) => l.stage === "visit_scheduled").length;
            return (
              <li key={loc.id}>
                <Card className="flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ink text-white">
                        <MapPin size={20} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <h3 className="t-h3 truncate">{loc.name}</h3>
                        <p className="truncate text-[13.5px] text-muted">{loc.city || "Ciudad sin definir"} · {loc.country}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditing(loc)}
                      aria-label={`Editar ${loc.name}`}
                      className="press -mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
                    >
                      <Pencil size={17} aria-hidden />
                    </button>
                  </div>

                  <dl className="mt-5 grid grid-cols-4 gap-2 rounded-[14px] bg-surface p-3 text-center">
                    {[
                      ["A la venta", forSale],
                      ["Vendidos", sold],
                      ["Consultas", locLeads.length],
                      ["Visitas", visits],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dd className="text-[20px] leading-none font-bold tabular-nums">{value}</dd>
                        <dt className="mt-1 text-[11.5px] font-medium text-muted">{label}</dt>
                      </div>
                    ))}
                  </dl>

                  <ul className="mt-4 flex flex-col gap-2 text-[13.5px]">
                    <li className="flex items-start gap-2">
                      <MapPin size={15} aria-hidden className="mt-0.5 shrink-0 text-muted" />
                      {loc.address || <span className="text-muted">Agregá una dirección</span>}
                    </li>
                    <li className="flex items-center gap-2 tabular-nums">
                      <Phone size={15} aria-hidden className="shrink-0 text-muted" />
                      {loc.phone || <span className="text-muted">Agregá un teléfono</span>}
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock size={15} aria-hidden className="shrink-0 text-muted" />
                      {loc.hours || <span className="text-muted">Agregá el horario</span>}
                    </li>
                  </ul>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {!isFirebaseConfigured && (
        <p className="text-[12.5px] text-muted">Modo demo: las ubicaciones se guardan en este navegador. Conectá Firebase para compartirlas con todos los visitantes.</p>
      )}

      <AnimatePresence>
        {editing && (
          <LocationDialog
            key={editing === "new" ? "new" : editing.id}
            location={editing === "new" ? null : editing}
            all={locations}
            carCount={editing === "new" ? 0 : vehicles.filter((v) => v.location === editing.name).length}
            onClose={() => setEditing(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LocationDialog({
  location,
  all,
  carCount,
  onClose,
}: {
  location: DealerLocation | null;
  all: DealerLocation[];
  carCount: number;
  onClose: () => void;
}) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    formRef.current?.querySelector<HTMLElement>("input")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      prev?.focus?.();
    };
  }, [onClose]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const input = {
      name: String(d.get("name") ?? ""),
      country: (String(d.get("country")) === "Argentina" ? "Argentina" : "Uruguay") as CountryName,
      city: String(d.get("city") ?? ""),
      address: String(d.get("address") ?? ""),
      phone: String(d.get("phone") ?? ""),
      hours: String(d.get("hours") ?? ""),
    };
    setBusy(true);
    setError(null);
    try {
      if (location) await updateLocation(location.id, input, all);
      else await addLocation(input, all);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la ubicación.");
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!location) return;
    setBusy(true);
    try {
      await removeLocation(location.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la ubicación.");
      setBusy(false);
    }
  }

  const field = "h-12 w-full rounded-[12px] bg-surface px-3.5 text-[15px] font-normal text-ink outline-none focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]";
  const label = "flex flex-col gap-1.5 text-[13px] font-semibold";
  // Renaming would orphan assigned cars, so the name is locked while cars use it.
  const nameLocked = !!location && carCount > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <motion.div aria-hidden className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
      <motion.form
        ref={formRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={onSubmit}
        noValidate
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
        transition={SPRING}
        className="relative flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] py-2 pr-2 pl-5">
          <h2 id={titleId} className="text-[17px] font-semibold tracking-[-0.015em]">{location ? `Editar ${location.name}` : "Agregar ubicación"}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="press grid size-11 place-items-center rounded-full text-muted hover:bg-surface">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              Nombre
              <input name="name" defaultValue={location?.name} readOnly={nameLocked} placeholder="Punta del Este" className={`${field} ${nameLocked ? "text-muted" : ""}`} />
            </label>
            <label className={label}>
              Ciudad
              <input name="city" defaultValue={location?.city} placeholder="Punta del Este" className={field} />
            </label>
            <label className={`${label} col-span-2`}>
              País
              <select name="country" defaultValue={location?.country ?? "Uruguay"} className={field}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {nameLocked && <p className="-mt-2 text-[12.5px] text-muted">El nombre no se puede cambiar mientras haya {carCount} autos publicados acá.</p>}
          <label className={label}>
            Dirección
            <input name="address" defaultValue={location?.address} autoComplete="off" className={field} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              Teléfono
              <input name="phone" type="tel" defaultValue={location?.phone} className={`${field} tabular-nums`} />
            </label>
            <label className={label}>
              Horario
              <input name="hours" defaultValue={location?.hours ?? "Lun a sáb, 10:00–19:00"} className={field} />
            </label>
          </div>
          {error && <p role="alert" className="text-[13.5px] text-[#D70015]">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-black/[0.06] p-4">
          {location ? (
            confirmDelete ? (
              <button type="button" onClick={onDelete} disabled={busy} className="press flex h-11 items-center gap-1.5 rounded-full bg-[#D70015] px-4 text-[14px] font-semibold text-white">
                <Trash2 size={16} aria-hidden /> Confirmar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={carCount > 0}
                title={carCount > 0 ? "Mové o despublicá los productos de esta zona antes de eliminarla" : undefined}
                className="press flex h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-[#D70015] hover:bg-[#D70015]/[0.06] disabled:text-muted disabled:hover:bg-transparent"
              >
                <Trash2 size={16} aria-hidden /> Eliminar
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="press h-11 rounded-full px-5 text-[14px] font-semibold hover:bg-surface">Cancelar</button>
            <button type="submit" disabled={busy} className="press flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-70">
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              Guardar
            </button>
          </div>
        </div>
      </motion.form>
    </div>
  );
}
