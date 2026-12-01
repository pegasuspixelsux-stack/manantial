import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old car-dealer URLs from the template this store was built on.
  async redirects() {
    return [
      { source: "/cars", destination: "/#catalog", permanent: true },
      { source: "/cars/:id", destination: "/#catalog", permanent: true },
      { source: "/autos/:path*", destination: "/#catalog", permanent: true },
      // The catalog lives on the homepage now (only 4 products); product detail pages stay at /productos/[id].
      { source: "/productos", destination: "/#catalog", permanent: false },
      // Contact lives on the homepage too (section below the products; phones use the "Contacto" collapsible).
      { source: "/contact", destination: "/#contacto-form", permanent: false },
      // The deliveries page became "Repartidores".
      { source: "/dashboard/appointments", destination: "/dashboard/repartidores", permanent: false },
      { source: "/financing", destination: "/calculadora", permanent: true },
      { source: "/abono", destination: "/calculadora", permanent: true },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
