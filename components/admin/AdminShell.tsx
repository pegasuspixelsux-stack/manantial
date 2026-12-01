"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ChevronDown, LayoutDashboard, LogOut, MapPin, Menu, PanelLeftClose, PanelLeftOpen, Settings, SlidersHorizontal, Store, UserCog, UserRound, Users, X, type LucideIcon, Droplets, ChartColumn, Truck } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { DealerProvider, useDealer } from "./DealerProvider";
import { Avatar } from "./ui";

const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

export const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Panel", icon: LayoutDashboard },
  { href: "/dashboard/leads", label: "Pedidos", icon: Users },
  { href: "/dashboard/inventory", label: "Productos", icon: Droplets },
  { href: "/dashboard/repartidores", label: "Repartidores", icon: Truck },
  { href: "/dashboard/reportes", label: "Reportes", icon: ChartColumn },
  { href: "/dashboard/locations", label: "Zonas", icon: MapPin },
  { href: "/dashboard/users", label: "Usuarios", icon: UserCog },
  { href: "/dashboard/settings", label: "Configuración", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}

// ── Persisted collapsed state ───────────────────────────────────────────────
const COLLAPSE_KEY = "luxora:sidebar-collapsed";
const listeners = new Set<() => void>();
function subscribeCollapsed(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function setCollapsedPersisted(v: boolean) {
  localStorage.setItem(COLLAPSE_KEY, v ? "1" : "0");
  listeners.forEach((l) => l());
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <DealerProvider>
      <MotionConfig reducedMotion="user">
        <Shell>{children}</Shell>
      </MotionConfig>
    </DealerProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    () => localStorage.getItem(COLLAPSE_KEY) === "1",
    () => false,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPath, setDrawerPath] = useState(pathname);
  // Close the mobile drawer whenever the route changes.
  if (drawerPath !== pathname) {
    setDrawerPath(pathname);
    setDrawerOpen(false);
  }
  const current = NAV.find((n) => isActive(pathname, n.href)) ?? NAV[0];

  return (
    <div className="flex min-h-dvh bg-surface text-ink">
      {/* Desktop/tablet sidebar */}
      <motion.aside
        aria-label="Barra lateral"
        initial={false}
        animate={{ width: collapsed ? 74 : 248 }}
        transition={SPRING}
        className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-black/[0.06] bg-white md:flex"
      >
        <SidebarContent collapsed={collapsed} pathname={pathname} onToggle={() => setCollapsedPersisted(!collapsed)} />
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && <MobileDrawer pathname={pathname} onClose={() => setDrawerOpen(false)} />}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav title={current.label} onMenu={() => setDrawerOpen(true)} />
        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  collapsed,
  pathname,
  onToggle,
  onClose,
  layoutId = "sidenav-active",
}: {
  collapsed: boolean;
  pathname: string;
  onToggle?: () => void;
  onClose?: () => void;
  layoutId?: string;
}) {
  const { source } = useDealer();
  return (
    <>
      <div className={`flex h-16 shrink-0 items-center border-b border-black/[0.06] ${collapsed ? "justify-center" : "justify-between pr-2 pl-5"}`}>
        {!collapsed && (
          <Link href="/dashboard" className="-ml-1 flex h-11 items-center gap-1.5 rounded-[8px] px-1">
            <span className="text-[17px] font-semibold tracking-[-0.03em]">Manantial</span>
            <span className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">Panel</span>
          </Link>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
            aria-expanded={!collapsed}
            className="press grid size-11 place-items-center rounded-[12px] text-muted hover:bg-surface hover:text-ink"
          >
            {collapsed ? <PanelLeftOpen size={19} aria-hidden /> : <PanelLeftClose size={19} aria-hidden />}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="press grid size-11 place-items-center rounded-[12px] text-muted hover:bg-surface"
          >
            <X size={19} aria-hidden />
          </button>
        )}
      </div>

      <nav aria-label="Panel" className="flex-1 overflow-y-auto p-3">
        <ul className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? label : undefined}
                  className={`press group relative flex h-11 items-center rounded-[12px] transition-colors duration-150 ${
                    collapsed ? "justify-center" : "gap-3 px-3"
                  } ${active ? "text-white" : "text-muted hover:bg-surface hover:text-ink"}`}
                >
                  {active && (
                    <motion.span layoutId={layoutId} aria-hidden className="absolute inset-0 rounded-[12px] bg-ink" transition={SPRING} />
                  )}
                  <Icon size={19} strokeWidth={active ? 2.25 : 2} aria-hidden className="relative shrink-0" />
                  {!collapsed && <span className="relative truncate text-[14.5px] font-medium">{label}</span>}
                  {collapsed && <Tooltip>{label}</Tooltip>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-black/[0.06] p-3">
        {source === "demo" && !collapsed && (
          <p className="mb-2 rounded-[12px] bg-[#D98C0F]/10 px-3 py-2 text-[12px] leading-snug text-[#8A5500]">
            <span className="font-semibold">Datos de demostración.</span> Agregá las claves de Firebase para cargar el inventario real.
          </p>
        )}
        <Link
          href="/"
          aria-label={collapsed ? "Ver tienda" : undefined}
          className={`press group relative flex h-11 items-center rounded-[12px] text-muted hover:bg-surface hover:text-ink ${
            collapsed ? "justify-center" : "gap-3 px-3"
          }`}
        >
          <Store size={19} aria-hidden className="shrink-0" />
          {!collapsed && <span className="text-[14.5px] font-medium">Ver tienda</span>}
          {collapsed && <Tooltip>Ver tienda</Tooltip>}
        </Link>
      </div>
    </>
  );
}

/** Rail tooltip: appears on hover (after a short delay) and on keyboard focus. */
function Tooltip({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 scale-[0.97] rounded-[8px] bg-ink px-2.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-[opacity,scale] duration-150 ease-out-strong group-hover:scale-100 group-hover:opacity-100 group-hover:delay-300 group-focus-visible:scale-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

function MobileDrawer({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    const html = document.documentElement;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = "";
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-white pt-[env(safe-area-inset-top)] shadow-xl"
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%", transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] } }}
        transition={SPRING}
      >
        <SidebarContent collapsed={false} pathname={pathname} onClose={onClose} layoutId="drawer-active" />
      </motion.div>
    </div>
  );
}

function TopNav({ title, onMenu }: { title: string; onMenu: () => void }) {
  const { source } = useDealer();
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-black/[0.06] bg-white/85 px-2 backdrop-blur-[12px] sm:px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-1">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Abrir menú"
          className="press grid size-11 place-items-center rounded-[12px] text-ink hover:bg-surface md:hidden"
        >
          <Menu size={20} aria-hidden />
        </button>
        <div className="flex min-w-0 items-center gap-2.5 pl-1 md:pl-0">
          <h1 className="t-h1-admin truncate">{title}</h1>
          {source === "demo" && (
            <span className="hidden h-6 items-center rounded-full bg-[#D98C0F]/12 px-2.5 text-[11.5px] font-semibold text-[#8A5500] sm:inline-flex">
              Datos demo
            </span>
          )}
        </div>
      </div>
      <UserMenu />
    </header>
  );
}

function UserMenu() {
  const { user, signOut } = useDealer();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        items[(i + 1) % items.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        items[(i - 1 + items.length) % items.length]?.focus();
      } else if (e.key === "Tab") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const name = user?.name ?? "…";
  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="press flex h-11 items-center gap-2.5 rounded-full py-1 pr-2 pl-1 hover:bg-surface"
      >
        <Avatar name={name} src={user?.photoURL} size={36} />
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[160px] truncate text-[14px] leading-tight font-semibold">{name}</span>
          <span className="block text-[12px] leading-tight text-muted">{user?.role ?? "Administrador"}</span>
        </span>
        <ChevronDown size={16} aria-hidden className={`text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            role="menu"
            aria-label="Cuenta"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="absolute top-full right-0 z-50 mt-2 w-64 origin-top-right rounded-[16px] border border-black/[0.06] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]"
          >
            <div className="px-3 pt-2 pb-2.5">
              <p className="truncate text-[14px] font-semibold">{name}</p>
              <p className="truncate text-[12.5px] text-muted">{user?.email}</p>
            </div>
            <div className="my-1 h-px bg-black/[0.06]" />
            <MenuLink href="/dashboard/settings#profile" icon={UserRound} onSelect={() => setOpen(false)}>
              Perfil
            </MenuLink>
            <MenuLink href="/dashboard/settings#preferences" icon={SlidersHorizontal} onSelect={() => setOpen(false)}>
              Preferencias
            </MenuLink>
            <div className="my-1 h-px bg-black/[0.06]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              className="flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14px] font-medium text-[#D70015] outline-none hover:bg-[#D70015]/[0.06] focus-visible:bg-[#D70015]/[0.06]"
            >
              <LogOut size={17} aria-hidden />
              Cerrar sesión
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuLink({
  href,
  icon: Icon,
  onSelect,
  children,
}: {
  href: string;
  icon: LucideIcon;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onSelect}
      className="flex h-11 items-center gap-3 rounded-[10px] px-3 text-[14px] font-medium text-ink outline-none hover:bg-surface focus-visible:bg-surface"
    >
      <Icon size={17} aria-hidden className="text-muted" />
      {children}
    </Link>
  );
}
