import { FinancingPage } from "@/components/luxora/FinancingPage";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Calculadora: ¿cuánta agua necesita tu casa? | Manantial",
  description:
    "Calculá cuánta agua toma tu hogar por día, semana y mes según cuántos adultos y niños son, y a cuántos bidones de 20 L equivale.",
  path: "/calculadora",
});

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Calculadora de agua", path: "/calculadora" }]))}
      />
      <FinancingPage />
    </>
  );
}
