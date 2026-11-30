"use client";

import Link from "next/link";
import { ArrowRight, LayoutDashboard, LogIn, UserRound } from "lucide-react";
import { useSessionUser } from "@/lib/useSession";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/**
 * Account access (moved out of the top bar): signed-in user with a link to the
 * dashboard, or a sign-in link when signed out.
 */
export function AccountCard({ compact = false }: { compact?: boolean }) {
  const user = useSessionUser();

  if (!user) {
    return (
      <div>
        <div className={`flex items-center gap-3 ${compact ? "" : "rounded-[18px] border border-black/[0.06] bg-white p-4"}`}>
          <div className="min-w-0 flex-1">
            <p className="text-[14.5px] font-semibold text-ink">¿Tenés un negocio?</p>
            <p className="text-[13px] leading-snug text-muted">Ingresá a tu cuenta mayorista para hacer pedidos.</p>
          </div>
          <Link
            href="/login"
            className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink pr-4 pl-3.5 text-[14px] font-semibold text-white"
          >
            <LogIn size={16} aria-hidden /> Ingresar
          </Link>
        </div>
        <p className="mt-2 px-1 text-[13.5px] text-muted">
          ¿Cuenta nueva?{" "}
          <Link href="/contact#consulta" className="inline-flex min-h-8 items-center font-semibold text-accent underline-offset-4 hover:underline">
            Registrá tu negocio
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${compact ? "" : "rounded-[18px] border border-black/[0.06] bg-white p-4"}`}>
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#2A2A2A] to-ink text-[15px] font-semibold text-white"
      >
        {initials(user.name) || <UserRound size={19} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14.5px] font-semibold text-ink">{user.name}</p>
        <p className="truncate text-[13px] text-muted">{user.email}</p>
      </div>
      <Link
        href="/dashboard"
        className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink pr-3.5 pl-3.5 text-[14px] font-semibold text-white"
      >
        <LayoutDashboard size={16} aria-hidden /> Ir al panel
        <ArrowRight size={14} strokeWidth={2.5} aria-hidden className="hidden sm:block" />
      </Link>
    </div>
  );
}
