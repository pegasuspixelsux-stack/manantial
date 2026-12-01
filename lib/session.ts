/**
 * Demo session for the dealership dashboard.
 *
 * NOT real authentication: any well-formed email + password signs in, and the
 * session is a readable cookie set in the browser. It exists so the
 * login → dashboard → sign-out flow works end to end. Swap in a real auth
 * provider before production use.
 */

export const SESSION_COOKIE = "luxora_session";

export type Session = {
  name: string;
  email: string;
  role: string;
};

export const DEMO_CREDENTIALS = { email: "demo@ejemplo.com", password: "manantial-demo" };

export function encodeSession(s: Session) {
  return encodeURIComponent(JSON.stringify(s));
}

export function decodeSession(raw: string | undefined | null): Session | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(decodeURIComponent(raw)) as Partial<Session>;
    if (typeof s.email !== "string" || typeof s.name !== "string") return null;
    return { name: s.name, email: s.email, role: typeof s.role === "string" ? s.role : "Administrador" };
  } catch {
    return null;
  }
}

/** Turn "maria.joseph@x.com" into "Maria Joseph". */
export function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  const words = local.split(/[._-]+/).filter(Boolean);
  if (words.length === 0) return "Usuario";
  return words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" ");
}

// ── Browser helpers ──────────────────────────────────────────────────────────

export function startSession(s: Session, remember: boolean) {
  const maxAge = remember ? `; max-age=${60 * 60 * 24 * 30}` : "";
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${SESSION_COOKIE}=${encodeSession(s)}; path=/; samesite=lax${maxAge}${secure}`;
}

export function endSession() {
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export function readSession(): Session | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return decodeSession(match?.slice(SESSION_COOKIE.length + 1));
}
