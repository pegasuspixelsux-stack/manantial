import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old car-dealer URLs from the template this store was built on.
  async redirects() {
    return [
      { source: "/cars", destination: "/productos", permanent: true },
      { source: "/cars/:id", destination: "/productos", permanent: true },
      { source: "/autos/:path*", destination: "/productos", permanent: true },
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
