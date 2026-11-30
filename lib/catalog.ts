/**
 * Product catalog + taxonomy. Dependency-free so both the storefront and the
 * inventory module can import it without a cycle.
 */

/** Presentations (sizes) — the storefront's category chips. */
export const CATEGORIES = ["600 ml", "1 L", "6 L", "Bidón 20 L"] as const;
export type Category = (typeof CATEGORIES)[number];

export const WATER_TYPES = ["Sin gas", "Con gas", "Baja en sodio"] as const;
export type WaterType = (typeof WATER_TYPES)[number];

/** A sales point name (see lib/locations.ts — managed from the dashboard). */
export type Location = string;

/** Catalog template used to generate the sample for-sale inventory (one per market). */
export type CatalogProduct = {
  /** Slug, also the base of the SKU */
  id: string;
  name: string;
  category: Category;
  waterType: WaterType;
  /** Volume of ONE container, in millilitres */
  volumeMl: number;
  /** Containers per sale unit (1 = individual) */
  packSize: number;
  container: string;
  /** Price in Uruguayan pesos (UYU) for the sale unit */
  price: number;
  featured: boolean;
  image: string;
  description: string;
};

export const BRAND = "Manantial";

/** Background-removed bottle shots (transparent WebP, cropped tight) — shown with breathing room. */
export const isCutoutImage = (src: string) => src.startsWith("/manantial/");

/** The four Manantial formats, one product each (images: public/manantial). */
export const CATALOG: CatalogProduct[] = [
  {
    id: "600ml-sin-gas", name: "Agua mineral sin gas 600 ml", category: "600 ml", waterType: "Sin gas", volumeMl: 600, packSize: 1,
    container: "Botella PET 100% reciclable", price: 45, featured: true, image: "/manantial/manantial_600.webp",
    description: "La botella individual para servir en mesa, minibares de hotel y heladeras de mostrador. Agua mineral natural de manantial, de bajo contenido en sodio.",
  },
  {
    id: "1l-sin-gas", name: "Agua mineral sin gas 1 L", category: "1 L", waterType: "Sin gas", volumeMl: 1000, packSize: 1,
    container: "Botella PET 100% reciclable", price: 60, featured: true, image: "/manantial/manantial_1l.webp",
    description: "El litro para servir en mesa en restaurantes y salones de hotel: agua mineral natural de manantial, sin gas y de bajo contenido en sodio.",
  },
  {
    id: "6l-sin-gas", name: "Agua mineral sin gas 6 L", category: "6 L", waterType: "Sin gas", volumeMl: 6000, packSize: 1,
    container: "Bidón PET con manija", price: 150, featured: true, image: "/manantial/manantial_6l.webp",
    description: "El bidón de 6 litros con manija para cocinas, cafeterías y barras: práctico para preparar café, mate y comidas.",
  },
  {
    id: "20l-sin-gas", name: "Agua mineral sin gas · Bidón 20 L", category: "Bidón 20 L", waterType: "Sin gas", volumeMl: 20000, packSize: 1,
    container: "Bidón retornable (canje de envase)", price: 290, featured: true, image: "/manantial/manantial_20l.webp",
    description: "Bidón de 20 litros para dispensers de oficinas, recepciones y cocinas: en cada entrega retiramos el vacío y dejamos uno lleno, sellado e higienizado.",
  },
];
