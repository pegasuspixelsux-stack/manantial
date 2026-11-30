// Crops the Unsplash stock photos (see CREDITS.md) into the site formats.
// Usage: node process-photos.mjs <srcDir> <publicDir>
import sharp from "sharp";
import { join } from "node:path";
import { mkdirSync } from "node:fs";

const [SRC, PUB] = process.argv.slice(2);

// crop: [left, top, width, height] in source pixels; mode "cover" = crop is already 4:3-ish,
// "contain" = fit the crop inside 4:3 over a blurred copy so the whole bottle stays visible.
const PRODUCTS = {
  "600ml-sin-gas": { crop: [200, 450, 1200, 1550], mode: "contain" },
  "600ml-con-gas": { crop: [225, 0, 1195, 896], mode: "cover" },
  "600ml-sin-gas-x12": { crop: [89, 0, 1422, 1067], mode: "cover" },
  "1500ml-sin-gas": { crop: [300, 400, 1000, 1600], mode: "contain" },
  "1500ml-con-gas": { crop: [66, 600, 1467, 1100], mode: "cover" },
  "1500ml-bajo-sodio": { crop: [300, 200, 1060, 795], mode: "cover" },
  "1500ml-sin-gas-x6": { crop: [89, 0, 1422, 1067], mode: "cover" },
  "gallon-sin-gas": { crop: [0, 1250, 1400, 1050], mode: "cover" },
  "gallon-sin-gas-x4": { crop: [0, 0, 1600, 1201], mode: "cover" },
  "6l-sin-gas": { crop: [150, 1100, 1350, 2050], mode: "contain" },
  "20l-sin-gas": { crop: [177, 0, 1423, 1067], mode: "cover" },
  "20l-sin-gas-x3": { crop: [89, 0, 1422, 1067], mode: "cover" },
};

// Hero: portrait 3:4 tiles of the three showcase sizes.
const HERO = {
  "hero-600ml": { from: "600ml-sin-gas", crop: [250, 500, 1100, 1467] },
  "hero-6l": { from: "6l-sin-gas", crop: [100, 1150, 1400, 1867] },
  "hero-20l": { from: "20l-sin-gas", crop: [693, 0, 800, 1067] },
};

const W = 1200, H = 900;
mkdirSync(join(PUB, "products"), { recursive: true });
mkdirSync(join(PUB, "hero"), { recursive: true });

const region = ([left, top, width, height]) => ({ left, top, width, height });

for (const [name, { crop, mode }] of Object.entries(PRODUCTS)) {
  const src = join(SRC, `${name}.jpg`);
  const out = join(PUB, "products", `${name}.webp`);
  const base = sharp(src).extract(region(crop));
  if (mode === "cover") {
    await base.resize(W, H, { fit: "cover" }).webp({ quality: 84 }).toFile(out);
  } else {
    const buf = await base.toBuffer();
    const bg = await sharp(buf).resize(W, H, { fit: "cover" }).blur(40).modulate({ brightness: 1.04 }).toBuffer();
    const fg = await sharp(buf).resize(W, H, { fit: "inside" }).toBuffer();
    await sharp(bg).composite([{ input: fg, gravity: "centre" }]).webp({ quality: 84 }).toFile(out);
  }
  console.log("product", name);
}

for (const [name, { from, crop }] of Object.entries(HERO)) {
  await sharp(join(SRC, `${from}.jpg`)).extract(region(crop)).resize(600, 800, { fit: "cover" }).webp({ quality: 84 }).toFile(join(PUB, "hero", `${name}.webp`));
  console.log("hero", name);
}

await sharp(join(SRC, "og.jpg")).extract(region([0, 1450, 1600, 840])).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 84, mozjpeg: true }).toFile(join(PUB, "og.jpg"));
await sharp(join(SRC, "login-bg.jpg")).webp({ quality: 82 }).toFile(join(PUB, "login-bg.webp"));
console.log("og + login-bg");
