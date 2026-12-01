"use client";

/**
 * Wholesale CUSTOMER sign-in (Acceso mayorista): username, email or phone + a 4-digit PIN.
 * Separate from the admin session (lib/session.ts): different cookie, and the /dashboard guard
 * (proxy.ts) only accepts the admin one, so customers can never open the panel.
 *
 * DEMO ONLY, like the admin login: accounts are the samples below, checked in the browser, and the
 * session is a readable cookie. Before real customers use it, PINs must be verified on the server
 * (hashed, with attempt limits / lockout) and the session signed — see the note in the README/handoff.
 */

import { useSyncExternalStore } from "react";

export const CUSTOMER_COOKIE = "manantial_cliente";
const CHANGE_EVENT = "manantial:customer-session";

export type CustomerSession = {
  id: string;
  /** Contact first name, used in the greeting */
  name: string;
  business: string;
};

type CustomerAccount = CustomerSession & { username: string; email: string; phone: string; pin: string };

/** Sample wholesale customers (created by the admin in a real setup). */
export const SAMPLE_CUSTOMERS: CustomerAccount[] = [
  { id: "cli-001", name: "Martín", business: "Restaurante La Rambla", username: "larambla", email: "compras@larambla.ejemplo.com", phone: "099123456", pin: "1234" },
  { id: "cli-002", name: "Lucía", business: "Hotel Punta Brava", username: "puntabrava", email: "lucia@puntabrava.ejemplo.com", phone: "098765432", pin: "2468" },
  { id: "cli-003", name: "Diego", business: "Almacén El Faro", username: "elfaro", email: "diego@elfaro.ejemplo.com", phone: "094555111", pin: "1357" },
];

const digits = (s: string) => s.replace(/\D/g, "");

/** Match username, email or phone (Uruguayan numbers with or without +598 / leading 0). */
function findAccount(identifier: string) {
  const id = identifier.trim().toLowerCase();
  const d = digits(id).replace(/^598/, "").replace(/^0/, "");
  return SAMPLE_CUSTOMERS.find(
    (c) => c.username === id || c.email === id || (d.length >= 8 && digits(c.phone).replace(/^0/, "") === d),
  );
}

export function signInCustomer(identifier: string, pin: string): CustomerSession | null {
  const acct = findAccount(identifier);
  if (!acct || acct.pin !== pin) return null;
  const session: CustomerSession = { id: acct.id, name: acct.name, business: acct.business };
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${CUSTOMER_COOKIE}=${encodeURIComponent(JSON.stringify(session))}; path=/; samesite=lax; max-age=${60 * 60 * 24 * 30}${secure}`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return session;
}

export function signOutCustomer() {
  document.cookie = `${CUSTOMER_COOKIE}=; path=/; max-age=0; samesite=lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function read(): CustomerSession | null {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CUSTOMER_COOKIE}=`));
  if (!raw) return null;
  try {
    const s = JSON.parse(decodeURIComponent(raw.slice(CUSTOMER_COOKIE.length + 1))) as Partial<CustomerSession>;
    return typeof s.id === "string" && typeof s.name === "string" && typeof s.business === "string" ? (s as CustomerSession) : null;
  } catch {
    return null;
  }
}

let cache: { raw: string; s: CustomerSession | null } = { raw: "", s: null };
function snapshot() {
  const raw = document.cookie;
  if (raw !== cache.raw) cache = { raw, s: read() };
  return cache.s;
}
function subscribe(cb: () => void) {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener("focus", cb);
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener("focus", cb);
  };
}

/** Signed-in wholesale customer (or null; always null during SSR). */
export function useCustomer(): CustomerSession | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

/**
 * Open the "Acceso mayorista" sheet: in place on the homepage (the home switches back to its main
 * tab and the hero opens the sheet, also if it mounts a moment later), otherwise via /?acceso=mayorista.
 */
export const OPEN_CUSTOMER_LOGIN_EVENT = "manantial:open-customer-login";
export const PENDING_CUSTOMER_LOGIN_KEY = "manantial:open-customer-login";
export function openCustomerLogin() {
  if (window.location.pathname === "/") {
    sessionStorage.setItem(PENDING_CUSTOMER_LOGIN_KEY, "1");
    window.dispatchEvent(new Event(OPEN_CUSTOMER_LOGIN_EVENT));
  } else window.location.assign(new URL("/?acceso=mayorista", window.location.origin).href);
}
