"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarSync, Droplets, Eye, EyeOff, Info, Loader2, Sparkles, Truck } from "lucide-react";
import { authErrorMessage, signInDemo, signInWithEmail, signUpWithEmail } from "@/lib/auth";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useId, useState, type FormEvent } from "react";

type Mode = "signin" | "signup";
type Errors = Partial<Record<"name" | "email" | "password", string>>;

const PROMISES = [
  { icon: Truck, label: "Entregas programadas" },
  { icon: Droplets, label: "Precios mayoristas" },
  { icon: CalendarSync, label: "Pedidos recurrentes" },
];

export function LoginView() {
  const [mode, setMode] = useState<Mode>("signin");

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh overflow-hidden bg-ink text-white">
        <Image src="/login-bg.webp" alt="" fill preload sizes="100vw" className="object-cover" />
        {/* 50% overlay for legibility */}
        <div aria-hidden className="absolute inset-0 bg-black/50" />

        <div className="relative mx-auto grid min-h-dvh w-full max-w-[1440px] grid-rows-[auto_1fr] px-5 pt-[max(12px,env(safe-area-inset-top))] pb-[calc(env(safe-area-inset-bottom)+24px)] sm:px-8 lg:px-10">
          <header className="flex items-center justify-between">
            <Link
              href="/"
              className="press -ml-1 flex h-11 items-center gap-1.5 rounded-full bg-white/15 pr-4 pl-3 text-[14px] font-medium backdrop-blur-md max-sm:hidden"
            >
              <ArrowLeft size={16} strokeWidth={2.25} aria-hidden />
              Volver al sitio
            </Link>
            <p className="text-[18px] font-extrabold tracking-[-0.02em] max-sm:flex max-sm:h-11 max-sm:items-center">Manantial</p>
          </header>

          <div className="grid items-center gap-8 py-8 max-sm:content-start max-sm:py-2 lg:grid-cols-2 lg:gap-16 lg:py-12">
            {/* Left column: brand message (phones: plain "Volver al sitio" link first, under the top bar) */}
            <section aria-labelledby="login-hero" className="max-w-[560px]">
              <Link href="/" className="-ml-0.5 mb-4 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-white/90 underline-offset-4 hover:underline sm:hidden">
                <ArrowLeft size={16} strokeWidth={2.25} aria-hidden />
                Volver al sitio
              </Link>
              <p className="text-[12px] font-semibold tracking-[0.16em] text-white/75 uppercase sm:text-[13px]">
                Manantial · Administración
              </p>
              <h2
                id="login-hero"
                className="mt-2 text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[44px] lg:text-[56px]"
              >
                Panel de
                <br />
                <span className="text-[#9FE3FF]">administración.</span>
              </h2>
              <p className="mt-3 max-w-[420px] text-[15px] leading-relaxed text-white/85 max-sm:hidden sm:text-[17px]">
                Pedidos, repartidores, productos y reportes de Manantial. Solo para el equipo; los clientes mayoristas ingresan desde “Acceso mayorista” en el sitio.
              </p>
              <ul className="mt-6 hidden flex-wrap gap-2 sm:flex">
                {PROMISES.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-[13px] font-medium backdrop-blur-md"
                  >
                    <Icon size={15} strokeWidth={2.25} aria-hidden className="text-[#FFD27A]" />
                    {label}
                  </li>
                ))}
              </ul>
            </section>

            {/* Right column: form. Phones: a bottom sheet that slides up on open. */}
            <div className="w-full max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-20 max-sm:max-h-[85dvh] max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:animate-[sheet-up_0.5s_cubic-bezier(0.32,0.72,0,1)] motion-reduce:animate-none sm:max-w-[440px] lg:justify-self-end">
              <AuthCard mode={mode} onModeChange={setMode} sheetOnPhones />
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

/** The wholesale sign-in / sign-up form on its own (used in the homepage "Acceso mayorista" sheet). */
export function WholesaleLogin() {
  const [mode, setMode] = useState<Mode>("signin");
  return <AuthCard mode={mode} onModeChange={setMode} bare />;
}

/**
 * `bare`: no card chrome, h2 heading (when embedded in a sheet on another page).
 * `sheetOnPhones`: on phones the card becomes a bottom sheet (square bottom, grab handle, safe-area padding).
 */
function AuthCard({ mode, onModeChange, bare = false, sheetOnPhones = false }: { mode: Mode; onModeChange: (m: Mode) => void; bare?: boolean; sheetOnPhones?: boolean }) {
  const ids = { name: useId(), email: useId(), password: useId(), remember: useId() };
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const isSignup = mode === "signup";
  const Heading = bare ? "h2" : "h1";

  /** Only follow same-site relative paths from ?next= */
  function destination() {
    const next = new URLSearchParams(window.location.search).get("next");
    return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  }

  async function run(action: () => Promise<void> | void) {
    setPending(true);
    setNotice(null);
    try {
      await action();
      router.replace(destination());
    } catch (err) {
      setPending(false);
      setNotice(authErrorMessage(err));
    }
  }

  function validate(form: FormData): Errors {
    const next: Errors = {};
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (isSignup && !name) next.name = "Ingresá tu nombre completo.";
    if (!email) next.email = "Ingresá tu usuario.";
    // Sign-up still needs a real email; signing in accepts a username (demo) or the email.
    else if (isSignup && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Ingresá un email válido.";
    if (!password) next.password = "Ingresá tu contraseña.";
    else if (isSignup && password.length < 8) next.password = "Usá al menos 8 caracteres.";
    return next;
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    // Temporary: an empty form signs straight into a demo session.
    if (!isSignup && !email && !password) {
      setErrors({});
      void run(signInDemo);
      return;
    }

    const next = validate(data);
    setErrors(next);
    const firstInvalid = (["name", "email", "password"] as const).find((k) => next[k]);
    if (firstInvalid) {
      setNotice(null);
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    const name = String(data.get("name") ?? "").trim();
    const remember = data.get("remember") === "on";
    void run(() => (isSignup ? signUpWithEmail(name, email, password) : signInWithEmail(email, password, remember)));
  }

  function switchMode() {
    onModeChange(isSignup ? "signin" : "signup");
    setErrors({});
    setNotice(null);
  }

  return (
    <div
      className={
        bare
          ? "text-ink"
          : `rounded-[28px] bg-white p-6 text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)] sm:p-8 ${
              sheetOnPhones ? "max-sm:rounded-b-none max-sm:pt-3 max-sm:pb-[calc(env(safe-area-inset-bottom)+24px)]" : ""
            }`
      }
    >
      {sheetOnPhones && <div aria-hidden className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" />}
      <Heading className="text-[26px] leading-tight font-bold tracking-[-0.025em]">
        {isSignup ? "Creá tu cuenta" : "Hola de nuevo"}
      </Heading>
      <p className="mt-1 text-[14.5px] text-muted">
        {isSignup
          ? "Abrí tu cuenta mayorista en menos de un minuto."
          : isFirebaseConfigured
            ? "Ingresá a tu cuenta mayorista."
            : "Modo demo: dejá los campos vacíos y tocá Ingresar."}
      </p>

      <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <AnimatePresence initial={false}>
          {isSignup && (
            <motion.div
              key="name"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
              className="-m-1 overflow-hidden p-1"
            >
              <Field id={ids.name} label="Nombre completo" error={errors.name}>
                <input
                  id={ids.name}
                  name="name"
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                  className={inputClass(!!errors.name)}
                />
              </Field>
            </motion.div>
          )}
        </AnimatePresence>

        <Field id={ids.email} label={isSignup ? "Email" : "Usuario"} error={errors.email}>
          <input
            id={ids.email}
            name="email"
            type={isSignup ? "email" : "text"}
            inputMode={isSignup ? "email" : "text"}
            autoComplete={isSignup ? "email" : "username"}
            autoCapitalize="none"
            placeholder={isSignup ? "vos@ejemplo.com" : "admin"}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? `${ids.email}-error` : undefined}
            className={inputClass(!!errors.email)}
          />
        </Field>

        <Field id={ids.password} label="Contraseña" error={errors.password}>
          <div className="relative">
            <input
              id={ids.password}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? `${ids.password}-error` : undefined}
              className={`${inputClass(!!errors.password)} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
              className="absolute top-0 right-0 grid size-12 place-items-center rounded-[14px] text-muted"
            >
              {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </Field>

        {!isSignup && (
          <div className="-my-1 flex items-center justify-between">
            <label htmlFor={ids.remember} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px]">
              <input id={ids.remember} name="remember" type="checkbox" className="size-[18px] accent-ink" />
              Recordarme
            </label>
            <button
              type="button"
              onClick={() => setNotice("La recuperación de contraseña todavía no está configurada. Dejá los campos vacíos para seguir con la demo.")}
              className="min-h-11 text-[14px] font-semibold text-accent"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="press mt-1 flex h-12 items-center justify-center gap-2 rounded-[14px] bg-ink text-[15.5px] font-semibold text-white disabled:opacity-80"
        >
          {pending && <Loader2 size={18} strokeWidth={2.5} aria-hidden className="animate-spin" />}
          {pending ? "Ingresando…" : isSignup ? "Crear cuenta" : "Ingresar"}
        </button>

        {isSignup && (
          <p className="text-center text-[12.5px] leading-snug text-muted">
            Al crear tu cuenta aceptás los{" "}
            <Link href="/terminos" className="font-semibold text-ink underline underline-offset-2">
              Términos y condiciones
            </Link>{" "}
            y la{" "}
            <Link href="/privacidad" className="font-semibold text-ink underline underline-offset-2">
              Política de privacidad
            </Link>
            .
          </p>
        )}

        {!isSignup && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(signInDemo)}
            className="press flex h-12 items-center justify-center gap-2 rounded-[14px] bg-surface text-[15px] font-semibold text-ink disabled:opacity-60"
          >
            <Sparkles size={17} strokeWidth={2.25} aria-hidden className="text-[#D98C0F]" />
            Continuar con la cuenta demo
          </button>
        )}

        <AnimatePresence initial={false}>
          {notice && (
            <motion.p
              key={notice}
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="flex items-start gap-2 rounded-[14px] bg-[#D70015]/[0.07] px-3.5 py-3 text-[13.5px] leading-snug text-[#B00012]"
            >
              <Info size={16} strokeWidth={2.25} aria-hidden className="mt-px shrink-0" />
              {notice}
            </motion.p>
          )}
        </AnimatePresence>
      </form>

      <p className="mt-6 text-center text-[14px] text-muted">
        {isSignup ? "¿Ya tenés cuenta?" : "¿Todavía no tenés cuenta mayorista?"}{" "}
        <button type="button" onClick={switchMode} className="min-h-11 font-semibold text-ink underline-offset-4 hover:underline">
          {isSignup ? "Ingresar" : "Crear una cuenta"}
        </button>
      </p>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-[#D70015]">
          {error}
        </p>
      )}
    </div>
  );
}

function inputClass(invalid: boolean) {
  return `h-12 w-full rounded-[14px] bg-surface px-4 text-[16px] text-ink outline-none transition-shadow duration-200 placeholder:text-muted focus-visible:outline-none focus:shadow-[0_0_0_2px_rgba(0,102,204,0.55)] ${
    invalid ? "shadow-[0_0_0_1.5px_#D70015]" : ""
  }`;
}
