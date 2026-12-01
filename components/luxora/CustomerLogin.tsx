"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { signInCustomer, type CustomerSession } from "@/lib/customerSession";

/** Only the username / email / phone is remembered on this device — never the PIN. */
const REMEMBER_KEY = "manantial:mayorista-usuario";
const savedUser = () => (typeof window === "undefined" ? "" : (localStorage.getItem(REMEMBER_KEY) ?? ""));

/**
 * "Acceso mayorista" form: username, email or phone + a 4-digit PIN. Customer accounts are created
 * by the admin; new businesses are sent to the contact form instead of a sign-up.
 */
export function CustomerLogin({ onSignedIn, onRegister }: { onSignedIn: (s: CustomerSession) => void; onRegister?: () => void }) {
  const ids = { user: useId(), pin: useId(), remember: useId() };
  const [user, setUser] = useState(savedUser);
  const [remember, setRemember] = useState(() => savedUser() !== "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [pin, setPin] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = user.trim();
    if (!id) return setError("Ingresá tu usuario, email o teléfono.");
    if (!/^\d{4}$/.test(pin)) return setError("El PIN tiene 4 números.");
    setPending(true);
    const s = signInCustomer(id, pin);
    if (!s) {
      setPending(false);
      setPin("");
      return setError("Usuario o PIN incorrectos.");
    }
    if (remember) localStorage.setItem(REMEMBER_KEY, id);
    else localStorage.removeItem(REMEMBER_KEY);
    onSignedIn(s);
  }

  const field = "h-12 w-full rounded-[14px] bg-surface px-4 text-[16px] text-ink outline-none placeholder:text-muted focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)]";

  return (
    <div className="text-ink">
      <h2 className="text-[26px] leading-tight font-bold tracking-[-0.025em]">Acceso mayorista</h2>
      <p className="mt-1 text-[14.5px] text-muted">Ingresá para ver tu catálogo y hacer pedidos.</p>

      <form noValidate onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
        <div>
          <label htmlFor={ids.user} className="mb-1.5 block text-[13.5px] font-semibold">
            Usuario, email o teléfono
          </label>
          <input
            id={ids.user}
            name="user"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="tunegocio"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            className={field}
          />
        </div>
        <div>
          <label htmlFor={ids.pin} className="mb-1.5 block text-[13.5px] font-semibold">
            PIN
          </label>
          <input
            id={ids.pin}
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            autoComplete="current-password"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="••••"
            className={`${field} text-center text-[22px] tracking-[0.6em] tabular-nums`}
          />
        </div>

        <label htmlFor={ids.remember} className="-my-1 flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px] text-ink">
          <input id={ids.remember} type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-5 accent-[#0F4C81]" />
          Recordar mi usuario
        </label>

        {error && (
          <p role="alert" className="text-[13.5px] text-[#D70015]">
            {error}
          </p>
        )}

        <button type="submit" disabled={pending} className="press mt-1 flex h-12 items-center justify-center gap-2 rounded-[14px] bg-[#0F4C81] text-[15.5px] font-semibold text-white disabled:opacity-80">
          {pending && <Loader2 size={18} className="animate-spin" aria-hidden />}
          Ingresar
        </button>
      </form>

      <p className="mt-3 rounded-[12px] bg-surface px-3 py-2 text-[12.5px] text-muted">
        Demo: usuario <strong className="text-ink">larambla</strong> · PIN <strong className="text-ink tabular-nums">1234</strong>
      </p>

      <p className="mt-4 text-center text-[14px] text-muted">
        ¿Todavía no tenés cuenta?{" "}
        <Link href="/#contacto-form" onClick={onRegister} className="font-semibold text-[#0F4C81] underline-offset-4 hover:underline">
          Registrá tu negocio
        </Link>
      </p>
    </div>
  );
}
