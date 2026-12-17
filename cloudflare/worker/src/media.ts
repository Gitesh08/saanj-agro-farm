import type { Env } from "./env";
import { json } from "./http";

const MB = 1024 * 1024;
export const MAX_ITEMS = 30;
const GALLERY_KEY = "meta/gallery.json";
const DEFAULT_CATEGORIES = ["Cottages", "Food", "Pool & Activities", "Farm & Nature", "Evenings", "Events"];
const MAX_CATEGORIES = 12;
const MAX_CATEGORY_NAME = 30;

/** Trimmed, single-spaced, 1-30 characters, no control characters or angle brackets. */
function cleanCategoryName(v: unknown) {
  if (typeof v !== "string") return undefined;
  const name = v.replace(/\s+/g, " ").trim();
  if (!name || name.length > MAX_CATEGORY_NAME || /[\u0000-\u001f\u007f<>]/.test(name)) return undefined;
  if (name.toLowerCase() === "all") return undefined; // the guest gallery's own "All" filter
  return name;
}

const IMAGE_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
};
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

const ROLES: Record<string, { types: Record<string, string>; max: number }> = {
  image: { types: IMAGE_TYPES, max: 10 * MB },
  thumb: { types: IMAGE_TYPES, max: 2 * MB },
  poster: { types: IMAGE_TYPES, max: 2 * MB },
  video: { types: VIDEO_TYPES, max: 60 * MB },
};

export const KEY_PATTERN =
  /^gallery\/\d{4}-\d{2}\/[0-9a-f-]{36}(-thumb|-poster)?\.(webp|jpg|png|avif|mp4|mov|webm)$/;

const base = (env: Env) => (env.MEDIA_PUBLIC_URL || "/files").replace(/\/$/, "");

/** Checks the first bytes, so a renamed file can't pass as a photo or video. */
function looksLike(bytes: Uint8Array, type: string) {
  const ascii = (s: number, e: number) => String.fromCharCode(...bytes.slice(s, e));
  switch (type) {
    case "image/jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png":
      return bytes[0] === 0x89 && ascii(1, 4) === "PNG";
    case "image/webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case "image/avif":
      return ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12));
    case "video/mp4":
    case "video/quicktime":
      return ["ftyp", "moov", "wide", "mdat", "free"].includes(ascii(4, 8));
    case "video/webm":
      return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
    default:
      return false;
  }
}

/* ---------- gallery list ---------- */

function cleanUrl(value: unknown, env: Env) {
  if (typeof value !== "string" || value.length > 600) return undefined;
  const b = base(env);
  if (value.startsWith(`${b}/`) && KEY_PATTERN.test(value.slice(b.length + 1))) return value;
  return value.startsWith("https://res.cloudinary.com/") ? value : undefined;
}
const str = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined);

function cleanItem(raw: Record<string, unknown>, env: Env, categories: string[]) {
  if (!raw || typeof raw !== "object") return null;
  const url = cleanUrl(raw.url, env);
  const id = str(raw.id, 80);
  if (!url || !id) return null;
  return {
    id,
    url,
    kind: raw.kind === "video" ? "video" : "image",
    category: categories.includes(raw.category as string) ? (raw.category as string) : undefined,
    thumbUrl: cleanUrl(raw.thumbUrl, env),
    posterUrl: cleanUrl(raw.posterUrl, env),
    filename: str(raw.filename, 200) ?? "",
    sizeBytes: num(raw.sizeBytes),
    originalBytes: num(raw.originalBytes),
    width: num(raw.width),
    height: num(raw.height),
    durationSec: num(raw.durationSec),
    createdAt: str(raw.createdAt, 40),
    slotCode: str(raw.slotCode, 40),
    placement: str(raw.placement, 80),
    label: str(raw.label, 120),
    ratio: str(raw.ratio, 40),
    resolution: str(raw.resolution, 80),
    format: str(raw.format, 40),
  };
}

export async function getGallery(env: Env) {
  const obj = await env.MEDIA.get(GALLERY_KEY);
  const data = obj ? ((await obj.json()) as { items?: unknown[]; categories?: string[] }) : {};
  return json({ items: data.items ?? [], categories: data.categories ?? null }, 200, {
    // Guests get a cached copy; owner edits show within about a minute.
    "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
  });
}

export async function putGallery(request: Request, env: Env) {
  const body = (await request.json().catch(() => null)) as { items?: unknown[]; categories?: unknown } | null;
  if (!body || !Array.isArray(body.items)) return { res: json({ error: "Invalid gallery data." }, 400) };
  if (body.items.length > MAX_ITEMS) {
    return { res: json({ error: `The gallery holds at most ${MAX_ITEMS} items.` }, 400) };
  }
  let categories = DEFAULT_CATEGORIES;
  if (body.categories !== undefined) {
    if (!Array.isArray(body.categories) || body.categories.length === 0 || body.categories.length > MAX_CATEGORIES) {
      return { res: json({ error: `Keep between 1 and ${MAX_CATEGORIES} categories.` }, 400) };
    }
    const names = body.categories.map(cleanCategoryName);
    if (names.some((n) => !n)) {
      return { res: json({ error: `Category names need 1 to ${MAX_CATEGORY_NAME} characters, without < or >, and can't be "All".` }, 400) };
    }
    if (new Set(names.map((n) => n!.toLowerCase())).size !== names.length) {
      return { res: json({ error: "Two categories have the same name." }, 400) };
    }
    categories = names as string[];
  }
  const items = body.items.map((i) => cleanItem(i as Record<string, unknown>, env, categories)).filter(Boolean);
  if (new Set(items.map((i) => i!.id)).size !== items.length) {
    return { res: json({ error: "Duplicate items in the gallery." }, 400) };
  }
  await env.MEDIA.put(GALLERY_KEY, JSON.stringify({ items, categories, savedAt: new Date().toISOString() }), {
    httpMetadata: { contentType: "application/json", cacheControl: "no-store" },
  });
  return { res: json({ ok: true, count: items.length }), count: items.length };
}

export async function uploadFile(request: Request, env: Env, url: URL) {
  const role = url.searchParams.get("role") ?? "";
  const rule = ROLES[role];
  if (!rule) return { res: json({ error: "Unknown file role." }, 400) };

  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim();
  const ext = rule.types[type];
  if (!ext) return { res: json({ error: "This file type isn't allowed." }, 415) };

  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > rule.max) return { res: json({ error: "File is too large." }, 413) };

  const buf = await request.arrayBuffer();
  if (!buf.byteLength) return { res: json({ error: "Empty file." }, 400) };
  if (buf.byteLength > rule.max) return { res: json({ error: "File is too large." }, 413) };
  if (!looksLike(new Uint8Array(buf.slice(0, 16)), type)) {
    return { res: json({ error: "The file content doesn't match its type." }, 415) };
  }

  const month = new Date().toISOString().slice(0, 7);
  const suffix = role === "thumb" ? "-thumb" : role === "poster" ? "-poster" : "";
  const key = `gallery/${month}/${crypto.randomUUID()}${suffix}.${ext}`;
  await env.MEDIA.put(key, buf, {
    httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" },
  });
  return { res: json({ key, url: `${base(env)}/${key}` }, 201), key, role, bytes: buf.byteLength };
}

export async function deleteFile(env: Env, key: string) {
  if (!KEY_PATTERN.test(key)) return { res: json({ error: "Invalid file key." }, 400) };
  await env.MEDIA.delete(key);
  return { res: json({ ok: true }), key };
}

/** Serves a stored file with long caching and byte ranges (Safari needs ranges to play video). */
export async function serveFile(request: Request, env: Env, key: string) {
  if (!KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });
  const obj = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");

  if (!("body" in obj)) {
    return new Response(null, { status: request.headers.has("If-None-Match") ? 304 : 412, headers });
  }

  let status = 200;
  let length = obj.size;
  if (request.headers.has("Range") && obj.range) {
    const r = obj.range as { offset?: number; length?: number; suffix?: number };
    const start = r.suffix !== undefined ? obj.size - r.suffix : r.offset ?? 0;
    length = r.suffix !== undefined ? r.suffix : r.length ?? obj.size - start;
    headers.set("Content-Range", `bytes ${start}-${start + length - 1}/${obj.size}`);
    status = 206;
  }
  headers.set("Content-Length", String(length));
  return new Response(request.method === "HEAD" ? null : (obj as R2ObjectBody).body, { status, headers });
}
