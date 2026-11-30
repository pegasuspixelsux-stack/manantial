"use client";

import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { getIdToken } from "@/lib/auth";
import { ikUrl, isImageKitConfigured, uploadToImageKit } from "@/lib/imagekit";
import { CATEGORIES, WATER_TYPES, type Category, type Location, type WaterType } from "@/components/luxora/data";
import { BRAND } from "@/lib/catalog";
import { useLocations } from "@/lib/locations";
import { dealerNameOf } from "@/lib/locationsData";
import { useDealer } from "./DealerProvider";
import { VEHICLE_STATUS_LABEL, vehicleTitle, type Vehicle, type VehicleStatus } from "./data";

/** Add a new product, or edit an existing one when `vehicle` is given. */
export function VehicleDialog({ open, vehicle, onClose }: { open: boolean; vehicle?: Vehicle | null; onClose: () => void }) {
  return <AnimatePresence>{open && <Dialog key={vehicle?.id ?? "new"} vehicle={vehicle ?? null} onClose={onClose} />}</AnimatePresence>;
}

/** Back-compat alias */
export const AddVehicleDialog = VehicleDialog;

const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

type Photo =
  | { kind: "existing"; key: string; url: string; fileId: string | null }
  | { kind: "new"; key: string; file: File; preview: string };


/** Keep a stored value selectable even if it isn't one of the standard options. */
const withValue = (options: string[], value?: string) => (value && !options.includes(value) ? [value, ...options] : options);

function Dialog({ vehicle, onClose }: { vehicle: Vehicle | null; onClose: () => void }) {
  const { addVehicle, updateVehicle, source } = useDealer();
  const { locations } = useLocations();
  const titleId = useId();
  const panelRef = useRef<HTMLFormElement>(null);
  const editing = vehicle !== null;
  const [photos, setPhotos] = useState<Photo[]>(() =>
    (vehicle?.images ?? []).map((url, i) => ({ kind: "existing", key: `${url}-${i}`, url, fileId: vehicle?.imageFileIds?.[i] ?? null })),
  );
  const [status, setStatus] = useState<VehicleStatus>(vehicle?.status ?? "available");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const live = source === "firestore";

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>("input:not([type=file])")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      prev?.focus?.();
    };
  }, [onClose, busy]);

  function removePhoto(key: string) {
    setPhotos((list) => {
      const p = list.find((x) => x.key === key);
      if (p?.kind === "new") URL.revokeObjectURL(p.preview);
      return list.filter((x) => x.key !== key);
    });
  }

  function makeCover(key: string) {
    setPhotos((list) => {
      const p = list.find((x) => x.key === key);
      return p ? [p, ...list.filter((x) => x.key !== key)] : list;
    });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = (k: string) => String(d.get(k) ?? "").trim();
    const name = text("name");
    const price = Number(d.get("price"));
    const volumeMl = Number(d.get("volumeMl"));
    const packSize = Math.max(1, Number(d.get("packSize")) || 1);
    const stock = Math.max(0, Number(d.get("stock")) || 0);
    if (!name || !price || !volumeMl) return setError("Completá nombre, volumen y precio.");
    if (photos.length === 0) return setError("Agregá al menos una foto.");
    setBusy(true);
    setError(null);
    try {
      // Only new photos are uploaded; existing ones keep their URL + fileId. Order is preserved (first = cover).
      let images: string[] = [];
      let imageFileIds: string[] = [];
      const fresh = photos.filter((p): p is Extract<Photo, { kind: "new" }> => p.kind === "new");
      let uploaded = new Map<string, { url: string; fileId: string }>();
      if (fresh.length && live) {
        if (!isImageKitConfigured) throw new Error("ImageKit no está configurado: agregá las claves de .env.example.");
        const token = await getIdToken();
        if (!token) throw new Error("Iniciá sesión con tu cuenta de Firebase para subir fotos.");
        const results = await Promise.all(fresh.map((p) => uploadToImageKit(p.file, token)));
        uploaded = new Map(fresh.map((p, i) => [p.key, results[i]]));
      }
      for (const p of photos) {
        if (p.kind === "existing") {
          images.push(p.url);
          imageFileIds.push(p.fileId ?? "");
        } else {
          const u = uploaded.get(p.key);
          images.push(u?.url ?? p.preview); // demo mode keeps the in-browser preview
          imageFileIds.push(u?.fileId ?? "");
        }
      }
      images = images.filter(Boolean);
      imageFileIds = imageFileIds.slice(0, images.length);

      const locName = text("location");
      const loc = locations.find((l) => l.name === locName);
      const data = {
        brand: vehicle?.brand ?? BRAND,
        name,
        category: text("category") as Category,
        waterType: text("waterType") as WaterType,
        volumeMl,
        packSize,
        container: text("container"),
        description: text("description"),
        price,
        stock,
        location: locName as Location,
        country: loc?.country ?? vehicle?.country ?? "Uruguay",
        city: loc?.city ?? vehicle?.city ?? "",
        dealerId: loc?.id ?? vehicle?.dealerId ?? "",
        dealerName: loc ? dealerNameOf(loc) : (vehicle?.dealerName ?? BRAND),
        status,
        images,
        imageFileIds,
      };
      if (vehicle) {
        await updateVehicle(vehicle.id, data);
      } else {
        const n = Date.now() % 10000;
        await addVehicle({ ...data, sku: `MAN-${String(n).padStart(4, "0")}`, featured: false, published: true });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el producto.");
      setBusy(false);
    }
  }

  const field = "h-12 w-full rounded-[12px] bg-surface px-3.5 text-[15px] font-normal text-ink outline-none focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]";
  const label = "flex flex-col gap-1.5 text-[13px] font-semibold";
  const v = vehicle;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <motion.div aria-hidden className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => !busy && onClose()} />
      <motion.form
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={onSubmit}
        noValidate
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
        transition={SPRING}
        className="relative flex max-h-[92dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] py-2 pr-2 pl-5">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-[17px] font-semibold tracking-[-0.015em]">
              {editing ? `Editar ${vehicleTitle(v!)}` : "Agregar producto"}
            </h2>
            {editing && <p className="text-[12.5px] text-muted tabular-nums">{v!.sku}</p>}
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Cerrar" className="press grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          {/* Photos */}
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Fotos</p>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              <AnimatePresence initial={false}>
                {photos.map((p, i) => {
                  const src = p.kind === "new" ? p.preview : p.url.startsWith("/") ? p.url : ikUrl(p.url, { w: 320, h: 240, fo: "auto" });
                  return (
                    <motion.li
                      key={p.key}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={SPRING}
                      className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-surface"
                    >
                      <button
                        type="button"
                        onClick={() => makeCover(p.key)}
                        disabled={i === 0}
                        aria-label={i === 0 ? `Foto ${i + 1}, portada` : `Foto ${i + 1}: usar como portada`}
                        className="block size-full"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" className="size-full object-cover" />
                      </button>
                      {i === 0 && (
                        <span className="pointer-events-none absolute bottom-1 left-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[10.5px] font-semibold text-white">Portada</span>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(p.key)}
                        aria-label={`Quitar foto ${i + 1}`}
                        className="absolute top-0 right-0 grid size-11 place-items-center"
                      >
                        <span className="grid size-6 place-items-center rounded-full bg-black/65 text-white backdrop-blur-sm">
                          <X size={13} strokeWidth={2.75} aria-hidden />
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
              <li>
                <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-black/15 bg-surface text-muted hover:border-black/30">
                  <ImagePlus size={20} aria-hidden />
                  <span className="text-[12px] font-medium">Agregar fotos</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const picked = [...(e.target.files ?? [])];
                      setPhotos((list) => [
                        ...list,
                        ...picked.map((file, i) => ({ kind: "new" as const, key: `new-${Date.now()}-${i}`, file, preview: URL.createObjectURL(file) })),
                      ]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </li>
            </ul>
            <p className="mt-1.5 text-[12px] text-muted">
              Tocá una foto para usarla como portada. {live ? "Las nuevas se suben a ImageKit.io al guardar." : "Modo demo: las fotos nuevas quedan en esta sesión del navegador."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className={`${label} col-span-2 sm:col-span-3`}>Nombre<input name="name" defaultValue={v?.name} className={field} placeholder="Agua mineral sin gas 600 ml" /></label>
            <label className={label}>Presentación<select name="category" defaultValue={v?.category} className={field}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className={label}>Tipo de agua<select name="waterType" defaultValue={v?.waterType} className={field}>{WATER_TYPES.map((w) => <option key={w}>{w}</option>)}</select></label>
            <label className={label}>Volumen (ml)<input name="volumeMl" type="number" inputMode="numeric" defaultValue={v?.volumeMl} placeholder="600" className={`${field} tabular-nums`} /></label>
            <label className={label}>Unidades por pack<input name="packSize" type="number" inputMode="numeric" min={1} defaultValue={v?.packSize ?? 1} className={`${field} tabular-nums`} /></label>
            <label className={label}>Precio (UYU)<input name="price" type="number" inputMode="decimal" defaultValue={v?.price} placeholder="45" className={`${field} tabular-nums`} /></label>
            <label className={label}>Stock<input name="stock" type="number" inputMode="numeric" min={0} defaultValue={v?.stock ?? 0} className={`${field} tabular-nums`} /></label>
            <label className={`${label} col-span-2`}>Envase<input name="container" defaultValue={v?.container} className={field} placeholder="Botella PET 100% reciclable" /></label>
            <label className={label}>Ubicación<select name="location" defaultValue={v?.location} className={field}>{withValue(locations.map((l) => l.name), v?.location).map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className={`${label} col-span-2 sm:col-span-3`}>Descripción<textarea name="description" defaultValue={v?.description} rows={3} className="w-full resize-none rounded-[12px] bg-surface p-3.5 text-[15px] font-normal text-ink outline-none focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]" /></label>
          </div>

          <div role="radiogroup" aria-label="Estado" className="grid grid-cols-3 rounded-[12px] bg-surface p-1">
            {(["available", "reserved", "sold"] as const).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={status === s} onClick={() => setStatus(s)} className="relative h-11 rounded-[9px] text-[14px] font-semibold">
                {status === s && <motion.span layoutId="status-seg" aria-hidden className="absolute inset-0 rounded-[9px] bg-white shadow-sm" transition={SPRING} />}
                <span className="relative">{VEHICLE_STATUS_LABEL[s]}</span>
              </button>
            ))}
          </div>

          {error && <p role="alert" className="text-[13.5px] text-[#D70015]">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-black/[0.06] p-4">
          <button type="button" onClick={onClose} disabled={busy} className="press h-11 rounded-full px-5 text-[14px] font-semibold hover:bg-surface">Cancelar</button>
          <button type="submit" disabled={busy} className="press flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-70">
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {busy ? "Guardando…" : editing ? "Guardar cambios" : "Guardar producto"}
          </button>
        </div>
      </motion.form>
    </div>
  );
}
