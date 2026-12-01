/**
 * ImageKit.io helpers (client-safe — no private key here).
 * Uploads are signed by /api/imagekit/auth, which keeps IMAGEKIT_PRIVATE_KEY on the server.
 */

export const IMAGEKIT_URL_ENDPOINT = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.replace(/\/+$/, "") ?? "";
export const IMAGEKIT_PUBLIC_KEY = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY ?? "";
export const isImageKitConfigured = Boolean(IMAGEKIT_URL_ENDPOINT && IMAGEKIT_PUBLIC_KEY);

export type ImageTransform = {
  w?: number;
  h?: number;
  /** Focus/crop: "auto" (smart), "face", "center"… */
  fo?: string;
  q?: number | "auto";
};

/**
 * Build a delivery URL with transformations (`tr=w-…,h-…,f-auto,q-auto,fo-…`).
 * - ImageKit URLs get the transformation appended.
 * - Relative paths (e.g. "/products/x.webp") are served through ImageKit when an
 *   endpoint is configured with this site as its web-folder origin
 *   (NEXT_PUBLIC_IMAGEKIT_PROXY_LOCAL=true); otherwise they are returned as-is.
 */
export function ikUrl(src: string, t: ImageTransform = {}) {
  const parts = [
    t.w && `w-${t.w}`,
    t.h && `h-${t.h}`,
    t.fo && `fo-${t.fo}`,
    "f-auto",
    `q-${t.q ?? "auto"}`,
  ].filter(Boolean);
  const tr = `tr=${parts.join(",")}`;

  const isImageKit = IMAGEKIT_URL_ENDPOINT && src.startsWith(IMAGEKIT_URL_ENDPOINT);
  if (isImageKit || src.includes("ik.imagekit.io")) {
    return `${src}${src.includes("?") ? "&" : "?"}${tr}`;
  }
  if (src.startsWith("/") && IMAGEKIT_URL_ENDPOINT && process.env.NEXT_PUBLIC_IMAGEKIT_PROXY_LOCAL === "true") {
    return `${IMAGEKIT_URL_ENDPOINT}${src}?${tr}`;
  }
  return src;
}

export type UploadResult = { url: string; fileId: string; name: string };

/** Delete files from ImageKit via the server (private key stays server-side). */
export async function deleteFromImageKit(fileIds: string[], idToken: string) {
  const res = await fetch("/api/imagekit/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fileIds }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "No se pudieron borrar las fotos.");
}

/** Upload a file straight to ImageKit using a short-lived server signature. */
export async function uploadToImageKit(file: File, idToken: string, folder = "/manantial/products"): Promise<UploadResult> {
  if (!isImageKitConfigured) throw new Error("ImageKit no está configurado.");

  const authRes = await fetch("/api/imagekit/auth", { headers: { Authorization: `Bearer ${idToken}` } });
  if (!authRes.ok) throw new Error((await authRes.json().catch(() => null))?.error ?? "No se pudo autorizar la subida.");
  const { token, expire, signature } = (await authRes.json()) as { token: string; expire: number; signature: string };

  const body = new FormData();
  body.append("file", file);
  body.append("fileName", file.name);
  body.append("folder", folder);
  body.append("useUniqueFileName", "true");
  body.append("publicKey", IMAGEKIT_PUBLIC_KEY);
  body.append("signature", signature);
  body.append("expire", String(expire));
  body.append("token", token);

  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", { method: "POST", body });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.url) throw new Error(json?.message ?? "Falló la subida.");
  return { url: json.url, fileId: json.fileId, name: json.name };
}
