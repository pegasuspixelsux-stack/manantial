import { ContactPage } from "@/components/luxora/ContactPage";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Contacto y pedidos mayoristas | Manantial",
  description:
    "Contactá a Manantial para pedidos mayoristas de agua mineral: WhatsApp, teléfono y entregas programadas en Montevideo, Maldonado y Rocha.",
  path: "/contact",
});

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Contacto", path: "/contact" }]))}
      />
      <ContactPage />
    </>
  );
}
