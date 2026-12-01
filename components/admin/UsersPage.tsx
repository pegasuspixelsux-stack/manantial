"use client";

import { AnimatePresence, motion } from "motion/react";
import { Loader2, Search, UserPlus, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { formatRelative, ROLE_DESCRIPTION, ROLE_LABEL, type TeamUser, type UserRole } from "./data";
import { useDealer } from "./DealerProvider";
import { Avatar, Card, Skeleton } from "./ui";

const ROLE_BADGE: Record<UserRole, string> = {
  owner: "bg-ink text-white",
  admin: "bg-[#2563EB]/10 text-[#1D4ED8]",
  sales: "bg-[#16A34A]/10 text-[#15803D]",
  driver: "bg-[#0891B2]/10 text-[#0E7490]",
  viewer: "bg-black/[0.06] text-muted",
};

const TH = "h-10 px-3 text-left text-[11.5px] font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase first:pl-5 last:pr-5";
const TD = "border-t border-black/[0.05] px-3 py-3 align-middle first:pl-5 last:pr-5";

export function UsersPage() {
  const { users, now, state, source } = useDealer();
  const [query, setQuery] = useState("");
  const [inviting, setInviting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => [u.name, u.email, ROLE_LABEL[u.role]].some((s) => s.toLowerCase().includes(q)));
  }, [users, query]);

  const active = users.filter((u) => u.status === "active").length;
  const invited = users.length - active;
  const loading = state === "loading";

  return (
    <div className="flex flex-col gap-4">
      {/* Summary */}
      <h2 className="sr-only">Resumen del equipo</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Integrantes del equipo" value={users.length} loading={loading} />
        <Stat label="Activos" value={active} tint="text-[#2563EB]" loading={loading} />
        <Stat label="Invitaciones pendientes" value={invited} tint="text-[#B87400]" loading={loading} />
      </div>

      <Card className="min-w-0 pb-2">
        <div className="flex flex-col gap-3 px-5 pt-4 pb-2 xl:flex-row xl:items-center xl:justify-between">
          <h2 className="t-h2">Todos los usuarios</h2>
          <div className="flex min-w-0 items-center gap-2">
            <label className="relative flex h-11 min-w-0 flex-1 items-center rounded-[12px] bg-surface focus-within:shadow-[0_0_0_2px_rgba(0,102,204,0.55)] xl:w-64 xl:flex-none">
              <Search size={16} aria-hidden className="pointer-events-none absolute left-3 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar usuarios…"
                aria-label="Buscar usuarios por nombre, email o rol"
                className="h-full w-full min-w-0 bg-transparent pr-3 pl-9 text-[15px] outline-none placeholder:text-muted focus-visible:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setInviting(true)}
              className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink pr-4 pl-3.5 text-[14px] font-semibold text-white"
            >
              <UserPlus size={17} strokeWidth={2.25} aria-hidden />
              Invitar usuario
            </button>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse">
            <caption className="sr-only">Equipo del concesionario</caption>
            <thead>
              <tr>
                <th scope="col" className={TH}>Usuario</th>
                <th scope="col" className={TH}>Rol</th>
                <th scope="col" className={TH}>Estado</th>
                <th scope="col" className={`${TH} text-right`}>Última actividad</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      <td className={TD}><Skeleton className="h-9 w-48" /></td>
                      <td className={TD}><Skeleton className="h-5 w-16" /></td>
                      <td className={TD}><Skeleton className="h-5 w-16" /></td>
                      <td className={TD}><Skeleton className="ml-auto h-4 w-14" /></td>
                    </tr>
                  ))
                : filtered.map((u) => <UserRow key={u.id} user={u} now={now} />)}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <p className="border-t border-black/[0.05] px-5 py-8 text-center text-[14px] text-muted">
              {users.length === 0 ? "Todavía no hay integrantes. Invitá al primer usuario." : `Ningún usuario coincide con “${query}”.`}
            </p>
          )}
        </div>
      </Card>

      {source === "demo" && (
        <p className="text-[12.5px] text-muted">Modo demo: las invitaciones se guardan solo en esta sesión. Conectá Firebase para guardarlas.</p>
      )}

      <InviteDialog open={inviting} onClose={() => setInviting(false)} />
    </div>
  );
}

function UserRow({ user: u, now }: { user: TeamUser; now: Date }) {
  return (
    <tr className="transition-colors duration-150 hover:bg-black/[0.015]">
      <td className={`${TD} w-full max-w-0`}>
        <div className="flex items-center gap-3">
          <Avatar name={u.name} src={u.photoUrl} size={36} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-ink">{u.name}</p>
            <p className="truncate text-[12.5px] text-muted">{u.email}</p>
          </div>
        </div>
      </td>
      <td className={TD}>
        <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap ${ROLE_BADGE[u.role]}`}>
          {ROLE_LABEL[u.role]}
        </span>
      </td>
      <td className={TD}>
        {u.status === "active" ? (
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap text-ink">
            <span aria-hidden className="size-1.5 rounded-full bg-[#16A34A]" />
            Activo
          </span>
        ) : (
          <span className="inline-flex h-6 items-center rounded-full bg-[#D98C0F]/12 px-2.5 text-[12px] font-semibold whitespace-nowrap text-[#9A5F00]">
            Invitado
          </span>
        )}
      </td>
      <td className={`${TD} text-right text-[13px] whitespace-nowrap text-muted tabular-nums`}>
        {u.lastActiveAt ? <time dateTime={u.lastActiveAt.toISOString()}>{formatRelative(u.lastActiveAt, now)}</time> : "—"}
      </td>
    </tr>
  );
}

function Stat({ label, value, tint = "text-ink", loading }: { label: string; value: number; tint?: string; loading: boolean }) {
  return (
    <Card className="px-5 py-4">
      <h3 className="text-[13.5px] font-medium text-muted">{label}</h3>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-12" />
      ) : (
        <p className={`mt-1 text-[30px] leading-none font-bold tracking-[-0.03em] tabular-nums ${tint}`}>{value}</p>
      )}
    </Card>
  );
}

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open && <InvitePanel onClose={onClose} />}</AnimatePresence>;
}

function InvitePanel({ onClose }: { onClose: () => void }) {
  const { inviteUser } = useDealer();
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [role, setRole] = useState<UserRole>("sales");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name")).trim();
    const email = String(data.get("email")).trim();
    if (!name) return setError("Ingresá el nombre de la persona.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Ingresá un email válido.");
    setBusy(true);
    setError(null);
    try {
      await inviteUser({ name, email, role });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar la invitación.");
      setBusy(false);
    }
  }

  const field = "h-12 w-full rounded-[12px] bg-surface px-3.5 text-[15px] font-normal text-ink outline-none focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
      />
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
        transition={{ type: "spring", stiffness: 400, damping: 32 }}
        className="relative flex w-full max-w-[460px] flex-col rounded-[24px] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] py-2 pr-2 pl-5">
          <h2 id={titleId} className="text-[17px] font-semibold tracking-[-0.015em]">Invitar usuario</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="press grid size-11 place-items-center rounded-full text-muted hover:bg-surface">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Nombre completo
            <input name="name" autoComplete="off" placeholder="Lucía Pereira" className={field} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Email
            <input name="email" type="email" inputMode="email" autoComplete="off" placeholder="lucia@turestaurante.com" className={field} />
          </label>

          <fieldset>
            <legend className="mb-1.5 text-[13px] font-semibold">Rol</legend>
            <div role="radiogroup" className="flex flex-col gap-1">
              {(["admin", "sales", "driver", "viewer"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={role === r}
                  onClick={() => setRole(r)}
                  className={`flex min-h-12 items-center gap-3 rounded-[12px] border px-3.5 py-2 text-left transition-colors duration-150 ${
                    role === r ? "border-ink bg-black/[0.02]" : "border-black/[0.08] hover:bg-surface"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`grid size-[18px] shrink-0 place-items-center rounded-full border-2 ${role === r ? "border-ink" : "border-black/20"}`}
                  >
                    {role === r && <span className="size-2 rounded-full bg-ink" />}
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold">{ROLE_LABEL[r]}</span>
                    <span className="block text-[12.5px] text-muted">{ROLE_DESCRIPTION[r]}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p role="alert" className="text-[13.5px] text-[#D70015]">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-black/[0.06] p-4">
          <button type="button" onClick={onClose} className="press h-11 rounded-full px-5 text-[14px] font-semibold hover:bg-surface">
            Cancelar
          </button>
          <button type="submit" disabled={busy} className="press flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-70">
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
            Enviar invitación
          </button>
        </div>
      </motion.form>
    </div>
  );
}
