"use client";

import { updateProfile } from "firebase/auth";
import { Camera, Check, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { getIdToken } from "@/lib/auth";
import { firebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { isImageKitConfigured, uploadToImageKit } from "@/lib/imagekit";
import { VehicleDialog } from "./AddVehicleDialog";
import { formatAppointment, vehicleTitle, type Lead, type Vehicle, type VehicleStatus } from "./data";
import { ConfirmDialog } from "./ConfirmDialog";
import { AnimatePresence, motion } from "motion/react";
import { TIME_SLOTS } from "@/lib/leads";
import { useDealer } from "./DealerProvider";
import { EmptyState } from "./Overview";
import { VehiclesTable } from "./tables";
import { Avatar, Card, CardHeader, StageBadge, VehicleThumb } from "./ui";

export function InventoryPage() {
  const { vehicles, now, state, source, setVehicleStatus, setVehiclePublished, deleteVehicle } = useDealer();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = vehicles.find((v) => v.id === editingId) ?? null;
  const [filter, setFilter] = useState<"all" | "unpublished" | VehicleStatus>("all");
  const [deleting, setDeleting] = useState<Vehicle | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const live = source === "firestore";
  if (state === "ready" && live && vehicles.length === 0) return <EmptyState />;
  const shown =
    filter === "all" ? vehicles : filter === "unpublished" ? vehicles.filter((v) => v.published === false) : vehicles.filter((v) => v.status === filter);
  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2400);
  };
  return (
    <>
      <Card className="min-w-0 pb-2">
        <div className="flex flex-col gap-3 px-5 pt-4 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="t-h2">
            Autos a la venta <span className="text-muted tabular-nums">· {shown.length}</span>
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              aria-label="Filtrar por estado"
              className="h-11 rounded-[12px] bg-surface px-3 text-[14px] font-medium"
            >
              <option value="all">Todos los estados</option>
              <option value="available">Disponible</option>
              <option value="reserved">Reservado</option>
              <option value="sold">Vendido</option>
              <option value="unpublished">No publicados</option>
            </select>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="press flex h-11 items-center gap-1.5 rounded-full bg-ink pr-4 pl-3.5 text-[14px] font-semibold text-white"
            >
              <Plus size={17} strokeWidth={2.5} aria-hidden />
              Agregar producto
            </button>
          </div>
        </div>
        <VehiclesTable
          caption="Productos publicados, más nuevos primero"
          vehicles={shown}
          now={now}
          loading={state === "loading"}
          onStatusChange={(id, s) => void setVehicleStatus(id, s)}
          thumbSize={96}
          actions={{
            onEdit: (v) => setEditingId(v.id),
            onTogglePublished: (v) => {
              const next = v.published === false;
              void setVehiclePublished(v.id, next);
              flash(next ? `${vehicleTitle(v)} publicado en la tienda` : `${vehicleTitle(v)} oculto de la tienda`);
            },
            onDelete: (v) => setDeleting(v),
          }}
        />
      </Card>
      <VehicleDialog open={adding} onClose={() => setAdding(false)} />
      <VehicleDialog open={editing !== null} vehicle={editing} onClose={() => setEditingId(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title={deleting ? `¿Eliminar ${vehicleTitle(deleting)}?` : ""}
        body="Se borra del inventario y de la tienda. Esta acción no se puede deshacer. Las consultas asociadas se conservan."
        confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const title = vehicleTitle(deleting);
          await deleteVehicle(deleting.id);
          setDeleting(null);
          flash(`${title} eliminado`);
        }}
      />
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-white shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function AppointmentsPage() {
  const { leads, now, setLeadStage } = useDealer();
  const withVisit = leads.filter((l) => l.appointmentDate);
  const upcoming = withVisit
    .filter((l) => l.stage === "visit_scheduled" && l.appointmentDate! >= startOfDay(now))
    .sort((a, b) => a.appointmentDate!.getTime() - b.appointmentDate!.getTime());
  const past = withVisit
    .filter((l) => !upcoming.includes(l))
    .sort((a, b) => b.appointmentDate!.getTime() - a.appointmentDate!.getTime())
    .slice(0, 12);

  const groups = new Map<string, Lead[]>();
  for (const l of upcoming) {
    const key = l.appointmentDate!.toLocaleDateString("es-UY", { weekday: "long", month: "long", day: "numeric" });
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="min-w-0 pb-2">
        <CardHeader id="upcoming" title={`Próximas entregas · ${upcoming.length}`} />
        {upcoming.length === 0 ? (
          <p className="px-5 pb-6 text-[14px] text-muted">No hay entregas agendadas. Los pedidos que se agendan en el sitio aparecen acá.</p>
        ) : (
          [...groups].map(([day, items]) => (
            <section key={day} aria-label={day}>
              <h3 className="border-t border-black/[0.05] bg-surface/60 px-5 py-2 text-[12px] font-semibold tracking-[0.04em] text-muted uppercase">{day}</h3>
              <ul>
                {items.map((l) => (
                  <VisitRow key={l.id} lead={l}>
                    <button
                      type="button"
                      onClick={() => void setLeadStage(l.id, "visited")}
                      className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] font-semibold hover:bg-black/[0.06]"
                    >
                      <Check size={15} aria-hidden /> Vino
                    </button>
                  </VisitRow>
                ))}
              </ul>
            </section>
          ))
        )}
      </Card>

      <Card className="min-w-0 pb-2">
        <CardHeader id="past" title="Visitas recientes" />
        <ul>
          {past.map((l) => (
            <VisitRow key={l.id} lead={l}>
              <StageBadge stage={l.stage} />
            </VisitRow>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function VisitRow({ lead: l, children }: { lead: Lead; children: React.ReactNode }) {
  const slot = TIME_SLOTS.find((t) => t.id === l.appointmentSlot);
  return (
    <li className="flex items-center gap-3 border-t border-black/[0.05] px-4 py-3 sm:px-5">
      <span className="grid w-14 shrink-0 text-center sm:w-16">
        <span className="text-[13px] font-semibold text-[#6D28D9]">{slot?.label ?? "—"}</span>
        <span className="text-[11.5px] text-muted tabular-nums">{slot?.range.split(" ")[0] ?? ""}</span>
      </span>
      <span className="hidden sm:block">
        <VehicleThumb src={l.vehicleImage} size={52} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold">{l.customerName}</p>
        <p className="truncate text-[12.5px] text-muted">
          {l.vehicleTitle} · <span className="tabular-nums">{l.phone}</span>
        </p>
        <p className="text-[12px] text-muted tabular-nums sm:hidden">{formatAppointment(l.appointmentDate!, l.appointmentSlot)}</p>
      </div>
      <span className="hidden text-[13px] text-muted tabular-nums sm:block">{formatAppointment(l.appointmentDate!, l.appointmentSlot)}</span>
      {children}
    </li>
  );
}

export function SettingsPage() {
  const { user, source, seedSampleData } = useDealer();
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const canUpload = source === "firestore" && isImageKitConfigured;

  async function onAvatar(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Iniciá sesión con Firebase para cambiar tu foto.");
      const up = await uploadToImageKit(file, token, "/manantial/avatars");
      const current = firebaseAuth().currentUser;
      if (current) await updateProfile(current, { photoURL: up.url });
      setPhoto(up.url);
      setMessage("Foto de perfil actualizada.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falló la subida.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid max-w-3xl gap-4">
      <Card className="pb-5">
        <div id="profile" className="scroll-mt-24">
          <CardHeader id="profile-title" title="Perfil" />
        </div>
        <div className="flex items-center gap-4 px-5 pt-2">
          <Avatar name={user?.name ?? "?"} src={photo ?? user?.photoURL} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-semibold">{user?.name}</p>
            <p className="truncate text-[13.5px] text-muted">{user?.email}</p>
            <p className="text-[13px] text-muted">{user?.role}</p>
          </div>
          <label
            className={`press flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-semibold ${
              canUpload ? "cursor-pointer bg-surface text-ink" : "cursor-not-allowed bg-surface text-muted"
            }`}
          >
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Camera size={16} aria-hidden />}
            Cambiar foto
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={!canUpload || busy}
              onChange={(e) => e.target.files?.[0] && onAvatar(e.target.files[0])}
            />
          </label>
        </div>
        {!canUpload && <p className="px-5 pt-3 text-[13px] text-muted">Para subir fotos necesitás las claves de Firebase e ImageKit (ver .env.example).</p>}
        {message && <p role="status" className="px-5 pt-3 text-[13px] text-ink">{message}</p>}
      </Card>

      <Card className="pb-5">
        <div id="preferences" className="scroll-mt-24">
          <CardHeader id="preferences-title" title="Preferencias y datos" />
        </div>
        <dl className="grid gap-3 px-5 pt-1 text-[14px]">
          <div className="flex justify-between gap-4"><dt className="text-muted">Origen de datos</dt><dd className="font-medium">{source === "firestore" ? "Cloud Firestore (en vivo)" : "Datos de ejemplo (modo demo)"}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Autenticación</dt><dd className="font-medium">{isFirebaseConfigured ? "Firebase Auth" : "Sesión demo"}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Entrega de imágenes</dt><dd className="font-medium">{isImageKitConfigured ? "ImageKit.io" : "Imágenes locales"}</dd></div>
        </dl>
        {source === "firestore" && (
          <button
            type="button"
            onClick={async () => setMessage((await seedSampleData()) === "seeded" ? "Datos de ejemplo cargados." : "Las colecciones ya tienen datos; no se cambió nada.")}
            className="press mx-5 mt-4 h-11 rounded-full bg-surface px-4 text-[14px] font-semibold"
          >
            Cargar datos de ejemplo en colecciones vacías
          </button>
        )}
      </Card>
    </div>
  );
}
