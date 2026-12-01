import { CATEGORIES } from "@/lib/catalog";
import { SAMPLE_NOW, type Vehicle } from "@/lib/inventory";
import { isClosed, PIPELINE_COLUMNS, type Lead } from "@/lib/leads";

export {
  SAMPLE_NOW,
  SAMPLE_VEHICLES,
  VEHICLE_STATUS_LABEL,
  vehicleTitle,
  type Vehicle,
  type VehicleStatus,
} from "@/lib/inventory";
export {
  SAMPLE_LEADS,
  STAGE_LABEL,
  STAGE_STEP,
  LEAD_STAGES,
  SELECTABLE_STAGES,
  PIPELINE_COLUMNS,
  nextStage,
  isClosed,
  formatAppointment,
  type Lead,
  type LeadStage,
} from "@/lib/leads";

const HOUR = 3_600_000;

// ── Team users ───────────────────────────────────────────────────────────────
export type UserRole = "owner" | "admin" | "sales" | "driver" | "viewer";
export type UserStatus = "active" | "invited";

export type TeamUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  photoUrl?: string | null;
  /** null for invited users who haven't signed in yet */
  lastActiveAt: Date | null;
  createdAt: Date;
};

export const ROLE_LABEL: Record<UserRole, string> = {
  owner: "Dueño",
  admin: "Administrador",
  sales: "Ventas",
  driver: "Repartidor",
  viewer: "Solo lectura",
};

export const ROLE_DESCRIPTION: Record<UserRole, string> = {
  owner: "Acceso total, facturación y equipo",
  admin: "Gestiona inventario, consultas y equipo",
  sales: "Gestiona consultas y visitas",
  driver: "Ve sus entregas asignadas",
  viewer: "Acceso de solo lectura",
};

const DAY = 24 * HOUR;
const user = (
  n: number,
  name: string,
  role: UserRole,
  status: UserStatus,
  activeHoursAgo: number | null,
  joinedDaysAgo: number,
): TeamUser => ({
  id: `user-${String(n).padStart(3, "0")}`,
  name,
  email: name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, ".") + "@ejemplo.com",
  role,
  status,
  photoUrl: null,
  lastActiveAt: activeHoursAgo === null ? null : new Date(SAMPLE_NOW.getTime() - activeHoursAgo * HOUR),
  createdAt: new Date(SAMPLE_NOW.getTime() - joinedDaysAgo * DAY),
});

export const SAMPLE_USERS: TeamUser[] = [
  user(1, "Pablo Ferreira", "owner", "active", 0.2, 420),
  user(2, "Ana Castro", "admin", "active", 1.5, 310),
  user(3, "Javier Morales", "sales", "active", 3, 240),
  user(4, "Laura Gutiérrez", "sales", "active", 26, 180),
  user(5, "Ignacio Ruiz", "sales", "active", 52, 120),
  user(6, "Mariana Vidal", "viewer", "active", 170, 90),
  user(7, "Bruno Herrera", "sales", "invited", null, 2),
  user(8, "Victoria Ortiz", "admin", "invited", null, 1),
  user(9, "Rodrigo Pereira", "driver", "active", 0.5, 200),
  user(10, "Gabriel Núñez", "driver", "active", 2, 150),
  user(11, "Emiliano Cabrera", "driver", "active", 5, 60),
];

// ── Derived metrics ─────────────────────────────────────────────────────────
export function computeMetrics(vehicles: Vehicle[], leads: Lead[], now: Date) {
  const total = vehicles.length;
  const sold = vehicles.filter((v) => v.status === "sold").length;
  const reserved = vehicles.filter((v) => v.status === "reserved").length;
  const available = total - sold - reserved;
  const forSale = total - sold;
  const weekAgo = now.getTime() - 7 * 24 * HOUR;
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const activeLeads = leads.filter((l) => !isClosed(l.stage)).length;

  const byStage = PIPELINE_COLUMNS.map((col) => ({
    ...col,
    count: leads.filter((l) => col.stages.includes(l.stage)).length,
  }));

  const byCategory = CATEGORIES.map((category) => {
    const inCat = vehicles.filter((v) => v.category === category);
    return {
      category,
      available: inCat.filter((v) => v.status !== "sold").length,
      sold: inCat.filter((v) => v.status === "sold").length,
    };
  });

  return {
    total,
    available,
    reserved,
    forSale,
    sold,
    addedThisWeek: vehicles.filter((v) => v.createdAt.getTime() >= weekAgo).length,
    forSalePct: total ? (forSale / total) * 100 : 0,
    soldPct: total ? (sold / total) * 100 : 0,
    totalLeads: leads.length,
    activeLeads,
    newToday: leads.filter((l) => l.createdAt >= dayStart).length,
    upcomingVisits: leads.filter((l) => l.stage === "visit_scheduled" && l.appointmentDate && l.appointmentDate >= now).length,
    byStage,
    byCategory,
  };
}

// ── Formatting ──────────────────────────────────────────────────────────────
const money = new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 });
export const formatMoney = (n: number) => money.format(n);
export const formatCount = (n: number) => n.toLocaleString("es-UY");
export const formatPct = (n: number) => `${n.toLocaleString("es-UY", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

export function formatRelative(date: Date, now: Date) {
  const diff = now.getTime() - date.getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "Recién";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d < 7) return `hace ${d} d`;
  return date.toLocaleDateString("es-UY", { month: "short", day: "numeric" });
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
