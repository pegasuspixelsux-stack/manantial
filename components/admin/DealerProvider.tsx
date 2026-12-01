"use client";

import {
  addDoc,
  collection,
  doc,
  getCountFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  deleteDoc,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getIdToken, signOut as authSignOut, watchUser, type AuthUser } from "@/lib/auth";
import { deleteFromImageKit } from "@/lib/imagekit";
import { firestore, isFirebaseConfigured } from "@/lib/firebase";
import { SAMPLE_NOW, SAMPLE_VEHICLES, type Vehicle, type VehicleStatus } from "@/lib/inventory";
import { num, str, toDate, toVehicle } from "@/lib/vehicleConvert";
import { isCountryName } from "@/lib/countries";
import { LEAD_STAGES, readDemoLeads, SAMPLE_LEADS, type Lead, type LeadStage } from "@/lib/leads";
import { updateDemoVehicles, useDemoVehicles } from "@/lib/demoVehicles";
import { SAMPLE_USERS, type TeamUser } from "./data";

type LoadState = "loading" | "ready" | "error";

type DealerContext = {
  user: AuthUser | null;
  /** "demo" = bundled sample data (editable in memory); "firestore" = live collections. */
  source: "demo" | "firestore";
  state: LoadState;
  error: string | null;
  vehicles: Vehicle[];
  leads: Lead[];
  users: TeamUser[];
  /** Reference "now" for relative dates (fixed in demo mode for determinism). */
  now: Date;
  signOut: () => Promise<void>;
  seedSampleData: () => Promise<"seeded" | "skipped">;
  addVehicle: (v: Omit<Vehicle, "id" | "createdAt">) => Promise<void>;
  updateVehicle: (id: string, patch: Partial<Omit<Vehicle, "id" | "createdAt">>) => Promise<void>;
  setVehicleStatus: (id: string, status: VehicleStatus) => Promise<void>;
  setVehiclePublished: (id: string, published: boolean) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
  setLeadStage: (id: string, stage: LeadStage) => Promise<void>;
  setLeadNotes: (id: string, notes: string) => Promise<void>;
  /** Assign an order to a driver (null = unassign). */
  assignDriver: (id: string, driverId: string | null) => Promise<void>;
  inviteUser: (u: Pick<TeamUser, "name" | "email" | "role">) => Promise<void>;
};

const Ctx = createContext<DealerContext | null>(null);

export function useDealer() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useDealer must be used inside <DealerProvider>");
  return ctx;
}

// ── Firestore converters ────────────────────────────────────────────────────
export { toVehicle };

function toLead(id: string, d: DocumentData): Lead {
  const stage: LeadStage = LEAD_STAGES.includes(d.stage) ? d.stage : "new_lead";
  return {
    id,
    customerName: str(d.customerName),
    phone: str(d.phone),
    email: str(d.email),
    vehicleId: str(d.vehicleId),
    vehicleTitle: str(d.vehicleTitle),
    vehiclePrice: num(d.vehiclePrice),
    vehicleImage: str(d.vehicleImage),
    dealerId: str(d.dealerId),
    dealerName: str(d.dealerName),
    country: isCountryName(d.country) ? d.country : "",
    landingPath: str(d.landingPath),
    sourcePath: str(d.sourcePath),
    stage,
    appointmentDate: d.appointmentDate ? toDate(d.appointmentDate) : null,
    appointmentSlot: d.appointmentSlot ?? null,
    message: str(d.message),
    notes: str(d.notes),
    driverId: typeof d.driverId === "string" && d.driverId ? d.driverId : null,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt ?? d.createdAt),
  };
}

function toUser(id: string, d: DocumentData): TeamUser {
  return {
    id,
    name: str(d.name),
    email: str(d.email),
    role: ["owner", "admin", "sales", "viewer"].includes(d.role) ? d.role : "viewer",
    status: d.status === "active" ? "active" : "invited",
    photoUrl: d.photoUrl ?? null,
    lastActiveAt: d.lastActiveAt ? toDate(d.lastActiveAt) : null,
    createdAt: toDate(d.createdAt),
  };
}

const ts = (d: Date | null) => (d ? Timestamp.fromDate(d) : null);

// ── Provider ────────────────────────────────────────────────────────────────
export function DealerProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  // Live collections
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [users, setUsers] = useState<TeamUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Demo collections (editable in memory; storefront leads from this browser merged in)
  // Demo inventory is shared with the storefront via localStorage (see lib/demoVehicles).
  const demoVehicles = useDemoVehicles();
  const [demoLeads, setDemoLeads] = useState<Lead[]>(SAMPLE_LEADS);
  const [demoUsers, setDemoUsers] = useState<TeamUser[]>(SAMPLE_USERS);

  useEffect(() => watchUser(setUser), []);
  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(location.pathname)}`);
  }, [user, router]);

  // Merge leads submitted on the storefront (demo mode) once on mount.
  // Runs after hydration (localStorage isn't available during SSR), so server and client markup match.
  useEffect(() => {
    const web = readDemoLeads();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (web.length) setDemoLeads((prev) => [...web.filter((w) => !prev.some((p) => p.id === w.id)), ...prev]);
  }, []);

  const live = isFirebaseConfigured && !!user && !user.demo;

  useEffect(() => {
    if (!live) return;
    const db = firestore();
    const onErr = (e: Error) => setError(e.message || "No se pudieron cargar los datos.");
    const subs = [
      onSnapshot(query(collection(db, "vehicles"), orderBy("createdAt", "desc")), (s) => setVehicles(s.docs.map((d) => toVehicle(d.id, d.data()))), onErr),
      onSnapshot(query(collection(db, "leads"), orderBy("createdAt", "desc")), (s) => setLeads(s.docs.map((d) => toLead(d.id, d.data()))), onErr),
      onSnapshot(query(collection(db, "users"), orderBy("createdAt", "desc")), (s) => setUsers(s.docs.map((d) => toUser(d.id, d.data()))), onErr),
    ];
    return () => subs.forEach((u) => u());
  }, [live]);

  const seedSampleData = useCallback(async () => {
    if (!live) return "skipped" as const;
    const db = firestore();
    // Non-destructive: only seed collections that are completely empty.
    const [vc, lc, uc] = await Promise.all(["vehicles", "leads", "users"].map((c) => getCountFromServer(collection(db, c))));
    const batch = writeBatch(db);
    let writes = 0;
    if (vc.data().count === 0)
      for (const { id, createdAt, ...v } of SAMPLE_VEHICLES) {
        batch.set(doc(db, "vehicles", id), { ...v, createdAt: ts(createdAt) });
        writes++;
      }
    if (lc.data().count === 0)
      for (const { id, createdAt, updatedAt, appointmentDate, ...l } of SAMPLE_LEADS) {
        batch.set(doc(db, "leads", id), { ...l, appointmentDate: ts(appointmentDate), createdAt: ts(createdAt), updatedAt: ts(updatedAt) });
        writes++;
      }
    if (uc.data().count === 0)
      for (const { id, createdAt, lastActiveAt, ...u } of SAMPLE_USERS) {
        batch.set(doc(db, "users", id), { ...u, createdAt: ts(createdAt), lastActiveAt: ts(lastActiveAt) });
        writes++;
      }
    if (writes === 0) return "skipped" as const;
    await batch.commit();
    return "seeded" as const;
  }, [live]);

  const addVehicle = useCallback(
    async (v: Omit<Vehicle, "id" | "createdAt">) => {
      if (!live) {
        updateDemoVehicles((prev) => [{ ...v, id: `demo-${Date.now()}`, createdAt: new Date() }, ...prev]);
        return;
      }
      await addDoc(collection(firestore(), "vehicles"), { ...v, createdAt: serverTimestamp() });
    },
    [live],
  );

  const updateVehicle = useCallback(
    async (id: string, patch: Partial<Omit<Vehicle, "id" | "createdAt">>) => {
      if (!live) {
        updateDemoVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
        return;
      }
      await updateDoc(doc(firestore(), "vehicles", id), { ...patch, updatedAt: serverTimestamp() });
    },
    [live],
  );

  const setVehiclePublished = useCallback(
    async (id: string, published: boolean) => {
      if (!live) {
        updateDemoVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, published } : v)));
        return;
      }
      await updateDoc(doc(firestore(), "vehicles", id), { published, updatedAt: serverTimestamp() });
    },
    [live],
  );

  const deleteVehicle = useCallback(
    async (id: string) => {
      if (!live) {
        updateDemoVehicles((prev) => prev.filter((v) => v.id !== id));
        return;
      }
      const vehicle = vehicles?.find((v) => v.id === id);
      await deleteDoc(doc(firestore(), "vehicles", id));
      // Best effort: remove the photos from ImageKit too (leads keep their own snapshot).
      const fileIds = (vehicle?.imageFileIds ?? []).filter(Boolean);
      if (fileIds.length) {
        const token = await getIdToken();
        if (token) await deleteFromImageKit(fileIds, token).catch(() => {});
      }
    },
    [live, vehicles],
  );

  const setVehicleStatus = useCallback(
    async (id: string, status: VehicleStatus) => {
      if (!live) {
        updateDemoVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
        return;
      }
      await updateDoc(doc(firestore(), "vehicles", id), { status });
    },
    [live],
  );

  const setLeadStage = useCallback(
    async (id: string, stage: LeadStage) => {
      // Water orders: completing a delivery doesn't change product stock (that was car-dealer logic).
      if (!live) {
        setDemoLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage, updatedAt: new Date() } : l)));
        return;
      }
      await updateDoc(doc(firestore(), "leads", id), { stage, updatedAt: serverTimestamp() });
    },
    [live],
  );

  const assignDriver = useCallback(
    async (id: string, driverId: string | null) => {
      if (!live) {
        setDemoLeads((prev) => prev.map((l) => (l.id === id ? { ...l, driverId, updatedAt: new Date() } : l)));
        return;
      }
      await updateDoc(doc(firestore(), "leads", id), { driverId, updatedAt: serverTimestamp() });
    },
    [live],
  );

  const setLeadNotes = useCallback(
    async (id: string, notes: string) => {
      if (!live) {
        setDemoLeads((prev) => prev.map((l) => (l.id === id ? { ...l, notes, updatedAt: new Date() } : l)));
        return;
      }
      await updateDoc(doc(firestore(), "leads", id), { notes, updatedAt: serverTimestamp() });
    },
    [live],
  );

  const inviteUser = useCallback(
    async (u: Pick<TeamUser, "name" | "email" | "role">) => {
      const email = u.email.trim().toLowerCase();
      const existing = live ? (users ?? []) : demoUsers;
      if (existing.some((x) => x.email.toLowerCase() === email)) throw new Error("Ese email ya está en el equipo.");
      const record = { name: u.name, email, role: u.role, status: "invited" as const, photoUrl: null, lastActiveAt: null };
      if (!live) {
        setDemoUsers((prev) => [{ ...record, id: `demo-${Date.now()}`, createdAt: new Date() }, ...prev]);
        return;
      }
      await addDoc(collection(firestore(), "users"), { ...record, createdAt: serverTimestamp() });
    },
    [live, users, demoUsers],
  );

  const signOut = useCallback(async () => {
    await authSignOut();
    router.replace("/login");
  }, [router]);

  const value = useMemo<DealerContext>(() => {
    const actions = { signOut, seedSampleData, addVehicle, updateVehicle, setVehicleStatus, setVehiclePublished, deleteVehicle, setLeadStage, setLeadNotes, assignDriver, inviteUser };
    if (!live) {
      return {
        user: user ?? null,
        source: "demo",
        state: user === undefined ? "loading" : "ready",
        error: null,
        vehicles: demoVehicles,
        leads: demoLeads,
        users: demoUsers,
        now: SAMPLE_NOW,
        ...actions,
      };
    }
    return {
      user: user ?? null,
      source: "firestore",
      state: error ? "error" : vehicles && leads && users ? "ready" : "loading",
      error,
      vehicles: vehicles ?? [],
      leads: leads ?? [],
      users: users ?? [],
      now: new Date(),
      ...actions,
    };
  }, [live, user, vehicles, leads, users, demoVehicles, demoLeads, demoUsers, error, signOut, seedSampleData, addVehicle, updateVehicle, setVehicleStatus, setVehiclePublished, deleteVehicle, setLeadStage, setLeadNotes, assignDriver, inviteUser]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
