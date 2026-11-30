import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/uy", "/ar", "/agua/", "/productos/", "/calculadora", "/privacidad", "/terminos", "/about", "/sitemap.xml"],
        disallow: ["/dashboard", "/login", "/api/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
