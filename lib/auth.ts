"use client";

import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { firebaseAuth, isFirebaseConfigured } from "./firebase";
import { endSession, nameFromEmail, readSession, startSession, type Session } from "./session";

export type AuthUser = Session & { uid: string; photoURL: string | null; demo: boolean };

const ROLE = "Administrador";

function fromFirebase(u: User): AuthUser {
  const email = u.email ?? "";
  return {
    uid: u.uid,
    email,
    name: u.displayName || nameFromEmail(email),
    role: ROLE,
    photoURL: u.photoURL,
    demo: false,
  };
}

/** Demo sign-in (no credentials). Temporary — remove once real accounts exist. */
export function signInDemo() {
  startSession({ name: "Admin Demo", email: "demo@ejemplo.com", role: ROLE }, false);
}

export async function signInWithEmail(email: string, password: string, remember: boolean) {
  if (!isFirebaseConfigured) {
    startSession({ name: nameFromEmail(email), email, role: ROLE }, remember);
    return;
  }
  const auth = firebaseAuth();
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const u = fromFirebase(cred.user);
  startSession({ name: u.name, email: u.email, role: ROLE }, remember);
}

export async function signUpWithEmail(name: string, email: string, password: string) {
  if (!isFirebaseConfigured) {
    startSession({ name, email, role: ROLE }, true);
    return;
  }
  const auth = firebaseAuth();
  await setPersistence(auth, browserLocalPersistence);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(cred.user, { displayName: name });
  startSession({ name: name || nameFromEmail(email), email, role: ROLE }, true);
}

export async function signOut() {
  endSession();
  if (isFirebaseConfigured) await fbSignOut(firebaseAuth()).catch(() => {});
}

/**
 * Subscribe to the signed-in user. Firebase is the source of truth when it
 * is configured and the user signed in with it; otherwise the demo cookie.
 */
export function watchUser(cb: (u: AuthUser | null) => void): () => void {
  const demoUser = (): AuthUser | null => {
    const s = readSession();
    return s ? { ...s, uid: "demo", photoURL: null, demo: true } : null;
  };

  if (!isFirebaseConfigured) {
    cb(demoUser());
    return () => {};
  }
  return onAuthStateChanged(firebaseAuth(), (u) => cb(u ? fromFirebase(u) : demoUser()));
}

export async function getIdToken(): Promise<string | null> {
  if (!isFirebaseConfigured) return null;
  return (await firebaseAuth().currentUser?.getIdToken()) ?? null;
}

/** Friendly copy for Firebase Auth error codes. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email o contraseña incorrectos.";
    case "auth/invalid-email":
      return "Ingresá un email válido.";
    case "auth/email-already-in-use":
      return "Ya existe una cuenta con ese email. Ingresá con ella.";
    case "auth/weak-password":
      return "Usá al menos 8 caracteres para la contraseña.";
    case "auth/too-many-requests":
      return "Demasiados intentos. Esperá un momento y volvé a probar.";
    case "auth/network-request-failed":
      return "Error de conexión. Revisá tu internet y volvé a probar.";
    default:
      return "Algo salió mal al ingresar. Volvé a intentarlo.";
  }
}
