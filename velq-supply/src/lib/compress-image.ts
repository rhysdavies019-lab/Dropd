"use client";

/**
 * Shrinks photos in the browser before upload (longest side 2000px, JPEG ~0.84).
 * Keeps uploads well under Vercel's ~4.5MB request limit. If a format can't be decoded
 * (e.g. HEIC outside Safari) the original file is kept.
 */
export async function compressImage(file: File, maxDim = 2000, quality = 0.84): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 350_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}

/** Compresses every file in a file input in place. Returns the new total size in bytes. */
export async function compressInput(input: HTMLInputElement) {
  const files = Array.from(input.files ?? []);
  const out = await Promise.all(files.map((f) => compressImage(f)));
  try {
    const dt = new DataTransfer();
    out.forEach((f) => dt.items.add(f));
    input.files = dt.files;
  } catch {
    return files.reduce((s, f) => s + f.size, 0);
  }
  return out.reduce((s, f) => s + f.size, 0);
}

export const UPLOAD_BUDGET_BYTES = 4 * 1024 * 1024;
