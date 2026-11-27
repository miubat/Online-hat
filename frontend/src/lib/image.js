"use client";
// Makes phone photos small before upload (NFR-04: fast on 3G; server limit is 2 MB).
// A 4 MB camera photo becomes a ~200-400 KB JPEG, max 1280 px on the long side.

const MAX_SIDE = 1280;
const QUALITY = 0.8;

export async function shrinkPhoto(file) {
  // Not a photo we can draw (or already tiny): send as is, the server will check it
  if (!file.type.startsWith("image/") || file.size < 300 * 1024) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // old browser: send the original
  }
}
