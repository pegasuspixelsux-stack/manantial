"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import { PageShell } from "./PageShell";

const { legal } = SITE;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="t-h2">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-[15px] leading-relaxed text-ink/80 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </section>
  );
}

const Updated = () => <p className="mb-8 text-[13px] text-muted">Última actualización: {legal.lastUpdated}</p>;

/**
 * Privacy policy under Uruguayan law: Ley 18.331 de Protección de Datos Personales,
 * Decreto 414/009 and Ley 19.670 (arts. 37–40). Describes only what this site actually collects.
 */
export function PrivacyPage() {
  return (
    <PageShell
      breadcrumb={[{ name: "Inicio", href: "/" }, { name: "Política de privacidad" }]}
      eyebrow="Legal"
      title="Política de privacidad"
      intro="Cómo recogemos, usamos y protegemos tus datos personales, de acuerdo con la Ley N.º 18.331 de Protección de Datos Personales de Uruguay."
    >
      <article className="max-w-[760px]">
        <Updated />

        <Section title="1. Responsable de la base de datos">
          <p>
            El responsable del tratamiento de los datos es <strong>{legal.companyName}</strong>, RUT {legal.rut}, con domicilio en {legal.address}{" "}
            (en adelante, “Manantial”). Para cualquier consulta sobre tus datos escribinos a <strong>{legal.email}</strong>.
          </p>
        </Section>

        <Section title="2. Qué datos recogemos">
          <ul>
            <li>
              <strong>Formularios de contacto y pedidos:</strong> nombre, teléfono, email (opcional), zona, producto y el mensaje que nos envíes.
            </li>
            <li>
              <strong>Cuenta mayorista:</strong> nombre, email y contraseña. La contraseña la gestiona nuestro proveedor de autenticación y nunca
              la vemos.
            </li>
            <li>
              <strong>Datos técnicos:</strong> la página por la que entraste al sitio y, si existen, los parámetros de campaña de la dirección
              (UTM), para saber qué páginas generan consultas.
            </li>
          </ul>
          <p>No recogemos datos sensibles ni datos de tarjetas de pago a través del sitio.</p>
        </Section>

        <Section title="3. Para qué los usamos">
          <ul>
            <li>Responder tus consultas y gestionar tus pedidos y entregas.</li>
            <li>Crear y administrar tu cuenta mayorista, y facturar.</li>
            <li>Mejorar el sitio y entender qué páginas generan consultas.</li>
            <li>Cumplir obligaciones legales, contables y tributarias.</li>
          </ul>
          <p>
            No vendemos ni cedemos tus datos a terceros para fines comerciales. Solo te enviaremos comunicaciones comerciales si nos diste tu
            consentimiento, y podés darte de baja en cualquier momento.
          </p>
        </Section>

        <Section title="4. Consentimiento">
          <p>
            Al enviar un formulario o crear una cuenta, nos das tu consentimiento libre, previo, expreso e informado para tratar tus datos con
            las finalidades indicadas, según el artículo 9 de la Ley N.º 18.331. Podés revocarlo en cualquier momento escribiendo a {legal.email}.
          </p>
        </Section>

        <Section title="5. Quién más accede a los datos">
          <p>Usamos proveedores que tratan los datos por cuenta nuestra y solo para prestarnos su servicio:</p>
          <ul>
            <li>
              <strong>Google Firebase</strong> (Google LLC): base de datos y autenticación de cuentas.
            </li>
            <li>
              <strong>Vercel Inc.</strong>: alojamiento del sitio web.
            </li>
          </ul>
          <p>
            Estos proveedores pueden almacenar los datos en servidores fuera de Uruguay, incluidos los Estados Unidos. Al aceptar esta política
            consentís esa transferencia internacional, conforme al artículo 23 de la Ley N.º 18.331. Ambos proveedores aplican medidas de
            seguridad y cláusulas contractuales de protección de datos.
          </p>
        </Section>

        <Section title="6. Cookies y almacenamiento local">
          <ul>
            <li>
              <strong>Cookie de sesión (necesaria):</strong> mantiene tu sesión iniciada en la cuenta mayorista.
            </li>
            <li>
              <strong>Almacenamiento de sesión:</strong> recuerda la página por la que entraste, solo mientras el navegador esté abierto.
            </li>
            <li>
              <strong>Preferencias:</strong> guarda en tu navegador opciones de visualización, como la cantidad de columnas del catálogo.
            </li>
          </ul>
          <p>No usamos cookies de publicidad ni de seguimiento de terceros. Podés borrarlas desde la configuración de tu navegador.</p>
        </Section>

        <Section title="7. Cuánto tiempo los conservamos">
          <p>
            Conservamos los datos mientras exista la relación comercial o mientras sean necesarios para la finalidad por la que se recogieron, y
            luego durante los plazos que exijan las normas contables y tributarias. Las consultas que no deriven en una relación comercial se
            eliminan dentro de los 24 meses.
          </p>
        </Section>

        <Section title="8. Tus derechos">
          <p>
            Como titular de los datos tenés derecho a <strong>acceder</strong> a ellos, <strong>rectificarlos</strong>,{" "}
            <strong>actualizarlos</strong>, pedir su <strong>inclusión</strong> o su <strong>supresión</strong> (artículos 14 y 15 de la Ley N.º
            18.331). Para ejercerlos, escribí a {legal.email} desde el email asociado a tus datos o con un documento que acredite tu identidad.
          </p>
          <p>
            Responderemos los pedidos de acceso dentro de los 5 días hábiles, y los de rectificación, actualización o supresión dentro de los 5
            días hábiles siguientes a la solicitud. El ejercicio de estos derechos es gratuito.
          </p>
          <p>
            Si considerás que no atendimos tu pedido, podés presentar una denuncia ante la <strong>Unidad Reguladora y de Control de Datos
            Personales (URCDP)</strong>, órgano de control de la Ley N.º 18.331:{" "}
            <a href="https://www.gub.uy/unidad-reguladora-control-datos-personales/" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline-offset-4 hover:underline">
              gub.uy/urcdp
            </a>
            .
          </p>
        </Section>

        <Section title="9. Seguridad">
          <p>
            Aplicamos medidas técnicas y organizativas razonables para proteger tus datos contra pérdida, acceso no autorizado o alteración:
            conexión cifrada (HTTPS), acceso restringido a la base de datos y contraseñas gestionadas por un proveedor especializado. Si ocurriera
            una vulneración de seguridad que afecte tus datos, te lo comunicaremos a vos y a la URCDP, según el artículo 38 de la Ley N.º 19.670.
          </p>
        </Section>

        <Section title="10. Menores de edad">
          <p>El sitio está dirigido a negocios y empresas. No recogemos a sabiendas datos de menores de 18 años.</p>
        </Section>

        <Section title="11. Cambios en esta política">
          <p>
            Podemos actualizar esta política. Publicaremos la versión vigente en esta página con su fecha de actualización y, si los cambios son
            importantes, te avisaremos por email.
          </p>
        </Section>

        <p className="mt-10 text-[14px] text-muted">
          Ver también los{" "}
          <Link href="/terminos" className="font-semibold text-accent underline-offset-4 hover:underline">
            Términos y condiciones de uso
          </Link>
          .
        </p>
      </article>
    </PageShell>
  );
}

/** Terms of use for a wholesale-only (B2B) storefront, governed by Uruguayan law. */
export function TermsPage() {
  return (
    <PageShell
      breadcrumb={[{ name: "Inicio", href: "/" }, { name: "Términos y condiciones" }]}
      eyebrow="Legal"
      title="Términos y condiciones de uso"
      intro="Las condiciones para usar este sitio y hacer pedidos mayoristas a Manantial."
    >
      <article className="max-w-[760px]">
        <Updated />

        <Section title="1. Quiénes somos">
          <p>
            Este sitio es operado por <strong>{legal.companyName}</strong>, RUT {legal.rut}, con domicilio en {legal.address}. Contacto:{" "}
            {legal.email}. Al usar el sitio aceptás estos términos y nuestra{" "}
            <Link href="/privacidad" className="font-semibold text-accent underline-offset-4 hover:underline">
              Política de privacidad
            </Link>
            .
          </p>
        </Section>

        <Section title="2. Venta solo mayorista">
          <p>
            Manantial vende exclusivamente por mayor a empresas y comercios: restaurantes, hoteles, oficinas y otros negocios. No vendemos a
            consumidores finales ni hacemos entregas a domicilio a particulares. Las entregas a negocios se realizan en Montevideo, Canelones,
            Maldonado y Rocha.
          </p>
        </Section>

        <Section title="3. Cuenta mayorista">
          <ul>
            <li>Para hacer pedidos necesitás una cuenta mayorista aprobada por Manantial.</li>
            <li>Los datos que nos des tienen que ser verdaderos y estar actualizados.</li>
            <li>Sos responsable de mantener la confidencialidad de tu contraseña y de los pedidos hechos desde tu cuenta.</li>
            <li>Podemos suspender o cerrar cuentas con datos falsos, deudas pendientes o uso indebido del sitio.</li>
          </ul>
        </Section>

        <Section title="4. Productos, precios y stock">
          <ul>
            <li>Las imágenes son ilustrativas; el envase puede variar levemente.</li>
            <li>
              Los precios están expresados en pesos uruguayos (UYU) y no incluyen IVA, que se suma en la factura. Las condiciones por volumen
              se acuerdan con cada cuenta mayorista.
            </li>
            <li>El stock y los precios pueden cambiar sin aviso. Un pedido queda confirmado cuando te lo confirmamos por WhatsApp o email.</li>
          </ul>
        </Section>

        <Section title="5. Pedidos, entregas y pagos">
          <ul>
            <li>Coordinamos el día y la franja horaria de cada entrega con tu negocio.</li>
            <li>Al recibir el pedido, revisalo y avisanos en el momento si hay faltantes o envases dañados.</li>
            <li>Los pagos se hacen en efectivo, débito o transferencia, o con la facturación acordada para tu cuenta.</li>
          </ul>
        </Section>

        <Section title="6. Bidones retornables">
          <p>
            Los bidones de 20 L son retornables y siguen siendo propiedad de Manantial, salvo que se compren con envase. En cada entrega
            retiramos los vacíos. Los bidones perdidos o dañados por mal uso se cobran al precio de envase vigente.
          </p>
        </Section>

        <Section title="7. Uso del sitio">
          <p>
            No está permitido usar el sitio con fines ilícitos, intentar acceder a áreas restringidas o a cuentas ajenas, ni copiar o reutilizar
            sus contenidos sin autorización. La marca Manantial, los textos y los diseños son de {legal.companyName} o se usan con licencia.
          </p>
        </Section>

        <Section title="8. Responsabilidad">
          <p>
            Hacemos lo posible para que la información del sitio sea correcta y esté disponible, pero puede contener errores o interrumpirse por
            mantenimiento. En la medida permitida por la ley, Manantial no responde por daños indirectos derivados del uso del sitio.
          </p>
        </Section>

        <Section title="9. Cambios">
          <p>Podemos modificar estos términos. La versión vigente es la publicada en esta página, con su fecha de actualización.</p>
        </Section>

        <Section title="10. Ley aplicable y jurisdicción">
          <p>
            Estos términos se rigen por las leyes de la República Oriental del Uruguay. Cualquier controversia se someterá a los tribunales
            competentes de Uruguay.
          </p>
        </Section>
      </article>
    </PageShell>
  );
}
