/** Markets served. URL codes are ISO 3166-1 alpha-2 (lowercase). */
export const COUNTRIES = [
  { code: "uy", name: "Uruguay", flag: "🇺🇾" },
  { code: "ar", name: "Argentina", flag: "🇦🇷" },
] as const;

export type CountryCode = (typeof COUNTRIES)[number]["code"];
export type CountryName = (typeof COUNTRIES)[number]["name"];

export const isCountryName = (v: unknown): v is CountryName => COUNTRIES.some((c) => c.name === v);
export const isCountryCode = (v: unknown): v is CountryCode => COUNTRIES.some((c) => c.code === v);
export const countryByCode = (code: CountryCode) => COUNTRIES.find((c) => c.code === code)!;
export const countryByName = (name: CountryName) => COUNTRIES.find((c) => c.name === name)!;
export const codeOf = (name: CountryName): CountryCode => countryByName(name).code;

/** URL-safe slug: "Bidón 20 L" → "bidon-20-l", "Con gas" → "con-gas". */
export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const countryPath = (name: CountryName) => `/${codeOf(name)}`;
/** Presentation landing, e.g. /agua/uy/bidon-20-l */
export const makePath = (name: CountryName, presentation: string) => `/agua/${codeOf(name)}/${slugify(presentation)}`;
/** Presentation + water type landing, e.g. /agua/uy/600-ml/con-gas */
export const modelPath = (name: CountryName, presentation: string, waterType: string) => `${makePath(name, presentation)}/${slugify(waterType)}`;
