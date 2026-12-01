/**
 * Lead + appointment domain: the 6-step sales follow-up pipeline.
 */
import { addDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore";
import { firestore, isFirebaseConfigured } from "./firebase";
import { SAMPLE_NOW, SAMPLE_VEHICLES, vehicleTitle, type Vehicle } from "./inventory";
import { countryPath, makePath, type CountryName } from "./countries";
import { getAttribution } from "./attribution";

export type LeadStage =
  | "new_lead"
  | "contacted"
  | "visit_scheduled"
  | "visited"
  | "negotiation"
  | "closed_won"
  | "closed_lost";

export const LEAD_STAGES: LeadStage[] = [
  "new_lead",
  "contacted",
  "visit_scheduled",
  "visited",
  "negotiation",
  "closed_won",
  "closed_lost",
];

/**
 * Orders flow in 4 steps: Nuevo → Confirmado → En entrega → Completado. The stored stage keys are
 * unchanged (existing records stay valid); older intermediate stages fold into those 4 steps.
 */
export const STAGE_LABEL: Record<LeadStage, string> = {
  new_lead: "Nuevo",
  contacted: "Confirmado",
  visit_scheduled: "Confirmado · entrega agendada",
  visited: "En entrega",
  negotiation: "En entrega · pago pendiente",
  closed_won: "Completado",
  closed_lost: "Cancelado",
};

/** Stages offered when changing an order's stage by hand. */
export const SELECTABLE_STAGES: LeadStage[] = ["new_lead", "contacted", "visited", "closed_won", "closed_lost"];

export const STAGE_STEP: Record<LeadStage, number> = {
  new_lead: 1,
  contacted: 2,
  visit_scheduled: 2,
  visited: 3,
  negotiation: 3,
  closed_won: 4,
  closed_lost: 4,
};

/** The 4 order columns (Completados also holds cancelled orders, labelled as such). */
export const PIPELINE_COLUMNS: { step: number; label: string; stages: LeadStage[]; color: string }[] = [
  { step: 1, label: "Nuevos", stages: ["new_lead"], color: "#D98C0F" },
  { step: 2, label: "Confirmados", stages: ["contacted", "visit_scheduled"], color: "#2563EB" },
  { step: 3, label: "En entrega", stages: ["visited", "negotiation"], color: "#0891B2" },
  { step: 4, label: "Completados", stages: ["closed_won", "closed_lost"], color: "#16A34A" },
];

export const isClosed = (s: LeadStage) => s === "closed_won" || s === "closed_lost";

export function nextStage(s: LeadStage): LeadStage | null {
  const next: Partial<Record<LeadStage, LeadStage>> = {
    new_lead: "contacted",
    contacted: "visited",
    visit_scheduled: "visited",
    visited: "closed_won",
    negotiation: "closed_won",
  };
  return next[s] ?? null;
}

export type TimeSlot = "morning" | "afternoon" | "evening";
export const TIME_SLOTS: { id: TimeSlot; label: string; range: string; hour: number }[] = [
  { id: "morning", label: "Mañana", range: "8:00 – 12:00", hour: 8 },
  { id: "afternoon", label: "Tarde", range: "13:00 – 17:00", hour: 13 },
  { id: "evening", label: "Noche", range: "17:00 – 20:00", hour: 17 },
];

export type Lead = {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  vehicleId: string;
  vehicleTitle: string;
  vehiclePrice: number;
  vehicleImage: string;
  /** Attribution: selling point + market */
  dealerId: string;
  dealerName: string;
  country: CountryName | "";
  /** First page of the visitor's session, and the page the form was sent from */
  landingPath: string;
  sourcePath: string;
  stage: LeadStage;
  appointmentDate: Date | null;
  appointmentSlot: TimeSlot | null;
  message: string;
  notes: string;
  /** Assigned driver (a team user with the "driver" role); null = unassigned */
  driverId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// ── Sample leads (62, newest first) ─────────────────────────────────────────
const HOUR = 3_600_000;
const FIRST = ["Martín", "Lucía", "Santiago", "Valentina", "Mateo", "Camila", "Joaquín", "Sofía", "Nicolás", "Florencia", "Tomás", "Agustina", "Facundo", "Julieta", "Diego", "Micaela", "Federico", "Carolina", "Gonzalo", "Paula"];
const LAST = ["Rodríguez", "González", "Fernández", "Pérez", "Martínez", "García", "López", "Sosa", "Díaz", "Silva", "Romero", "Álvarez", "Suárez", "Benítez", "Acosta"];
const CYCLE: LeadStage[] = ["contacted", "visit_scheduled", "visited", "negotiation", "closed_won", "contacted", "closed_lost", "visit_scheduled", "new_lead", "negotiation"];

const forSale = SAMPLE_VEHICLES.filter((v) => v.status !== "sold");

/** Sample drivers (see SAMPLE_USERS in components/admin/data.ts). */
export const SAMPLE_DRIVER_IDS = ["user-009", "user-010", "user-011"];
const ASSIGNED: LeadStage[] = ["contacted", "visit_scheduled", "visited", "negotiation", "closed_won"];

export const SAMPLE_LEADS: Lead[] = Array.from({ length: 62 }, (_, i) => {
  const first = FIRST[(i * 7) % FIRST.length];
  const last = LAST[(i * 4 + 3) % LAST.length];
  const v = forSale[(i * 5) % forSale.length];
  const stage: LeadStage = i < 11 ? "new_lead" : CYCLE[i % CYCLE.length];
  const createdAt = new Date(SAMPLE_NOW.getTime() - (i < 11 ? i * 0.8 * HOUR + 0.3 * HOUR : (i - 10) * 9 * HOUR + 10 * HOUR));
  const slot = TIME_SLOTS[i % 3];
  let appointmentDate: Date | null = null;
  if (stage === "visit_scheduled") {
    appointmentDate = new Date(SAMPLE_NOW);
    appointmentDate.setDate(appointmentDate.getDate() + 1 + (i % 9));
    if (appointmentDate.getDay() === 0) appointmentDate.setDate(appointmentDate.getDate() + 1); // closed Sundays
    appointmentDate.setHours(slot.hour, 0, 0, 0);
  } else if (stage === "visited" || stage === "negotiation" || stage === "closed_won") {
    appointmentDate = new Date(createdAt.getTime() + 2 * 24 * HOUR);
    if (appointmentDate.getDay() === 0) appointmentDate.setDate(appointmentDate.getDate() - 1);
    appointmentDate.setHours(slot.hour, 0, 0, 0);
  }
  const driverId = ASSIGNED.includes(stage) ? SAMPLE_DRIVER_IDS[i % SAMPLE_DRIVER_IDS.length] : null;
  return {
    driverId,
    id: `lead-${String(i + 1).padStart(3, "0")}`,
    customerName: `${first} ${last}`,
    // Uruguay (+598 9x xxx xxx) or Argentina (+54 9 11 xxxx-xxxx) mobile formats, matched to the product's market
    phone:
      v.location === "Argentina"
        ? `+54 9 11 ${String(4000 + ((i * 377) % 5999))}-${String(1000 + ((i * 7919) % 8999))}`
        : `+598 9${(i % 9) + 1} ${String(100 + ((i * 211) % 899))} ${String(100 + ((i * 7919) % 899))}`,
    email: i % 3 === 0 ? "" : `${first}.${last}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() + "@example.com",
    vehicleId: v.id,
    vehicleTitle: vehicleTitle(v),
    vehiclePrice: v.price,
    vehicleImage: v.images[0],
    dealerId: v.dealerId,
    dealerName: v.dealerName,
    country: v.country,
    // Spread of realistic entry pages so attribution reports have data in demo mode
    landingPath: [`/productos/${v.id}`, makePath(v.country, v.category), countryPath(v.country), "/", `/productos/${v.id}`][i % 5],
    sourcePath: `/productos/${v.id}`,
    stage,
    appointmentDate,
    appointmentSlot: appointmentDate ? slot.id : null,
    message: i % 4 === 0 ? "¿Pueden entregar los sábados de mañana?" : "",
    notes: stage === "negotiation" ? "El cliente pidió precio por cantidad para su oficina." : "",
    createdAt,
    updatedAt: createdAt,
  } satisfies Lead;
});

// ── Lead capture (public storefront) ───────────────────────────────────────
export type NewLeadInput = {
  customerName: string;
  phone: string;
  email: string;
  message: string;
  appointmentDate: Date | null;
  appointmentSlot: TimeSlot | null;
  /** null = general inquiry from the Contact page */
  vehicle: Vehicle | null;
  /** Shown as the "car" line for general inquiries, e.g. "Consulta general · Uruguay" */
  subject?: string;
  /** Showroom for general inquiries (vehicle leads use the vehicle's dealer) */
  dealer?: { id: string; name: string; country: CountryName } | null;
};

const DEMO_KEY = "manantial:demo-leads";

/** Saves a new lead to Firestore, or to this browser in demo mode. */
export async function createLead(input: NewLeadInput): Promise<void> {
  const stage: LeadStage = input.appointmentDate ? "visit_scheduled" : "new_lead";
  const base = {
    customerName: input.customerName.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    message: input.message.trim(),
    notes: "",
    driverId: null,
    vehicleId: input.vehicle?.id ?? "",
    // A subject overrides the title (e.g. "Modelo similar a 2025 Porsche 911 GT3") while keeping the vehicle link.
    vehicleTitle: input.subject ?? (input.vehicle ? vehicleTitle(input.vehicle) : "Consulta general"),
    vehiclePrice: input.vehicle?.price ?? 0,
    vehicleImage: input.vehicle?.images[0] ?? "",
    dealerId: input.vehicle?.dealerId ?? input.dealer?.id ?? "",
    dealerName: input.vehicle?.dealerName ?? input.dealer?.name ?? "",
    country: (input.vehicle?.country ?? input.dealer?.country ?? "") as CountryName | "",
    ...getAttribution(),
    stage,
    appointmentSlot: input.appointmentSlot,
  };

  if (isFirebaseConfigured) {
    await addDoc(collection(firestore(), "leads"), {
      ...base,
      appointmentDate: input.appointmentDate ? Timestamp.fromDate(input.appointmentDate) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Always keep a copy on this device so the buyer can see "My visits".
  // In demo mode the dashboard also reads these.
  const now = new Date();
  const lead: Lead = { id: `web-${now.getTime()}`, ...base, appointmentDate: input.appointmentDate, createdAt: now, updatedAt: now };
  localStorage.setItem(DEMO_KEY, JSON.stringify([lead, ...readDemoLeads()]));
}

/** Visit requests / inquiries submitted from this browser. */
export function readDemoLeads(): Lead[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]") as (Omit<Lead, "createdAt" | "updatedAt" | "appointmentDate"> & {
      createdAt: string;
      updatedAt: string;
      appointmentDate: string | null;
    })[];
    return raw.map((l) => ({
      ...l,
      driverId: l.driverId ?? null,
      createdAt: new Date(l.createdAt),
      updatedAt: new Date(l.updatedAt),
      appointmentDate: l.appointmentDate ? new Date(l.appointmentDate) : null,
    }));
  } catch {
    return [];
  }
}

export function formatAppointment(d: Date, slot: TimeSlot | null) {
  const day = d.toLocaleDateString("es-UY", { weekday: "short", month: "short", day: "numeric" });
  const s = TIME_SLOTS.find((t) => t.id === slot);
  return s ? `${day} · ${s.label}` : day;
}
