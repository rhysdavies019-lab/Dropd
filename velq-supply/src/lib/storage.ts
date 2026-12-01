import "server-only";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { createClient } from "@supabase/supabase-js";

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/heic", "heic"],
]);
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export class UploadError extends Error {}

/**
 * Stores an uploaded image and returns its public URL.
 * Production: Supabase Storage (public bucket SUPABASE_STORAGE_BUCKET) via the service-role key.
 * Local dev without Supabase: writes to /public/uploads.
 */
export async function uploadImage(file: File, folder: "products" | "competitions" | "giveaways" | "leads") {
  if (!file || file.size === 0) throw new UploadError("Empty file.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Photos must be under 10MB each.");
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new UploadError("Photos must be JPG, PNG, WEBP, AVIF or HEIC.");
  const name = `${folder}/${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key && !key.startsWith("dummy")) {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "velq-media";
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { error } = await supabase.storage.from(bucket).upload(name, bytes, { contentType: file.type, upsert: false });
    if (error) throw new UploadError(`Upload failed: ${error.message}`);
    return supabase.storage.from(bucket).getPublicUrl(name).data.publicUrl;
  }
  if (process.env.NODE_ENV === "production") throw new UploadError("Storage is not configured (set SUPABASE_SERVICE_ROLE_KEY).");
  const dest = path.join(process.cwd(), "public", "uploads", name);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return `/uploads/${name}`;
}

export async function uploadImages(files: File[], folder: Parameters<typeof uploadImage>[1], max = 12) {
  const real = files.filter((f) => f && f.size > 0).slice(0, max);
  const urls: string[] = [];
  for (const f of real) urls.push(await uploadImage(f, folder));
  return urls;
}
