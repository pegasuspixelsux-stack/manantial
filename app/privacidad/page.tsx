import { PrivacyPage } from "@/components/luxora/LegalPages";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Política de privacidad | Manantial",
  description:
    "Cómo Manantial recoge, usa y protege tus datos personales según la Ley N.º 18.331 de Uruguay, y cómo ejercer tus derechos de acceso, rectificación y supresión.",
  path: "/privacidad",
});

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Política de privacidad", path: "/privacidad" }]))}
      />
      <PrivacyPage />
    </>
  );
}
