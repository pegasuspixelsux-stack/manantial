import { AboutPage } from "@/components/luxora/AboutPage";
import { breadcrumbLd, jsonLd, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Sobre Manantial: agua mineral natural para tu negocio",
  description:
    "Conocé Manantial: agua mineral natural de manantial para restaurantes, hoteles y comercios, con entregas programadas en Montevideo, Canelones, Maldonado y Rocha.",
  path: "/about",
});

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Sobre nosotros", path: "/about" }]))}
      />
      <AboutPage />
    </>
  );
}
