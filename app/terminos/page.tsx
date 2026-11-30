import { TermsPage } from "@/components/luxora/LegalPages";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Términos y condiciones de uso | Manantial",
  description:
    "Condiciones de uso del sitio y de venta mayorista de agua mineral Manantial: cuentas, pedidos, entregas, bidones retornables y ley aplicable.",
  path: "/terminos",
});

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Términos y condiciones", path: "/terminos" }]))}
      />
      <TermsPage />
    </>
  );
}
