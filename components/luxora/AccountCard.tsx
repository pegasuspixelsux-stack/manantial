"use client";

import Link from "next/link";
import { ArrowRight, LayoutDashboard, LogIn, UserRound } from "lucide-react";
import { useSessionUser } from "@/lib/useSession";
import { openCustomerLogin, signOutCustomer, useCustomer } from "@/lib/customerSession";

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
  const customer = useCustomer();

  if (!user && customer) {
    return (
      <div className={`flex items-center gap-3 ${compact ? "" : "rounded-[18px] bg-[#F4F8FC] p-4 ring-1 ring-[#DCE7F2]"}`}>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold text-ink">Hola, {customer.name}</p>
          <p className="truncate text-[13px] text-muted">{customer.business}</p>
        </div>
        <button type="button" onClick={signOutCustomer} className="press flex h-11 shrink-0 items-center rounded-full bg-[#E6F0FA] px-4 text-[14px] font-semibold text-[#0F4C81]">
          Cerrar sesión
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <div className={`flex items-center gap-3 ${compact ? "" : "rounded-[18px] bg-[#F4F8FC] p-4 ring-1 ring-[#DCE7F2]"}`}>
          <div className="min-w-0 flex-1">
            <p className="text-[14.5px] font-semibold text-ink">¿Tenés un negocio?</p>
            <p className="text-[13px] leading-snug text-muted">Ingresá a tu cuenta mayorista para hacer pedidos.</p>
          </div>
          <button
            type="button"
            onClick={openCustomerLogin}
            className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink pr-4 pl-3.5 text-[14px] font-semibold text-white"
          >
            <LogIn size={16} aria-hidden /> Ingresar
          </button>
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
    <div className={`flex items-center gap-3 ${compact ? "" : "rounded-[18px] bg-[#F4F8FC] p-4 ring-1 ring-[#DCE7F2]"}`}>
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
