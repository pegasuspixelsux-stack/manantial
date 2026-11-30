import type { Metadata } from "next";
import { LoginView } from "@/components/luxora/LoginView";

export const metadata: Metadata = {
  title: { absolute: "Acceso mayorista | Manantial" },
  description: "Ingresá a tu cuenta mayorista de Manantial para gestionar pedidos y entregas.",
  // Private area: keep out of search results.
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return <LoginView />;
}
