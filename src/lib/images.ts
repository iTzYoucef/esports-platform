import { randomUUID } from "node:crypto";
import { db } from "./supabase";

const EXTENSION: Record<string, string> = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif",
  "image/x-icon": "ico", "image/vnd.microsoft.icon": "ico",
};

/**
 * Forms send a new image as a data URI. This puts it in storage and returns its
 * address; an address that is already stored comes back unchanged.
 */
export async function storeImage(value: unknown, userId: string): Promise<string> {
  if (typeof value !== "string" || !value) return "";
  if (/^https:\/\//.test(value) || /^\/(?!\/)/.test(value)) return value;

  const match = value.match(/^data:([a-z0-9/.+-]+);base64,/i);
  const type = match?.[1].toLowerCase() ?? "";
  if (!match || !EXTENSION[type]) throw new Error("Use a PNG, JPEG, WebP, GIF, AVIF or ICO image");

  const { storage } = await db();
  const path = `${userId}/${randomUUID()}.${EXTENSION[type]}`;
  const { error } = await storage.from("images").upload(path, Buffer.from(value.slice(match[0].length), "base64"), {
    contentType: type,
    cacheControl: "31536000",
  });
  if (error) throw new Error(`The image was not saved: ${error.message}`);
  return storage.from("images").getPublicUrl(path).data.publicUrl;
}

/** Older records point at /images/*.jpg files that were never added to public/. */
export const imageUrl = (value?: string): string | null => (value && !value.startsWith("/images/") ? value : null);
