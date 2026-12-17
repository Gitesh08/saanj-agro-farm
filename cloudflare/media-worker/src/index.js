/**
 * Saanj media Worker: stores gallery files in R2 and the gallery list as JSON.
 *
 * Public:
 *   GET    /api/gallery                 -> { items: [...] }
 * Admin (behind Cloudflare Access; the JWT is verified here too):
 *   PUT    /api/admin/gallery           -> save the list (max 30 items)
 *   POST   /api/admin/media?role=...    -> upload one file, returns { url, key }
 *   DELETE /api/admin/media/<key>       -> delete one file
 *
 *   GET    /files/<key>                 -> serves a file (when SERVE_FILES = "true")
 *
 * Runs in the same Worker that serves the static site (wrangler.jsonc at the repo
 * root), so it works on a *.workers.dev address with no custom domain. MEDIA_PUBLIC_URL is "/files", so
 * stored links don't contain a hostname and keep working after a domain is added.
 */

const MB = 1024 * 1024;
const MAX_ITEMS = 30;
const GALLERY_KEY = "meta/gallery.json";
const CATEGORIES = ["Cottages", "Food", "Pool & Activities", "Farm & Nature", "Evenings", "Events"];

const IMAGE_TYPES = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif" };
const VIDEO_TYPES = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

const ROLES = {
  image: { types: IMAGE_TYPES, max: 10 * MB },
  thumb: { types: IMAGE_TYPES, max: 2 * MB },
  poster: { types: IMAGE_TYPES, max: 2 * MB },
  video: { types: VIDEO_TYPES, max: 60 * MB },
};

const KEY_PATTERN = /^gallery\/\d{4}-\d{2}\/[0-9a-f-]{36}(-thumb|-poster)?\.(webp|jpg|png|avif|mp4|mov|webm)$/;

/* ---------- helpers ---------- */

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

/** The site's own address unless ALLOWED_ORIGIN overrides it (local dev on another port). */
const allowedOrigin = (request, env) => env.ALLOWED_ORIGIN || new URL(request.url).origin;

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  // Same-origin requests need no CORS headers.
  if (!origin || origin === new URL(request.url).origin || origin !== allowedOrigin(request, env)) {
    return {};
  }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

/** Checks the first bytes of a file so a renamed file can't pass as a photo or video. */
function looksLike(bytes, type) {
  const ascii = (start, end) => String.fromCharCode(...bytes.slice(start, end));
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

/* ---------- Cloudflare Access JWT check ---------- */

let certCache = { at: 0, keys: [] };

function b64urlToBytes(s) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function accessKeys(team) {
  if (Date.now() - certCache.at < 60 * 60 * 1000 && certCache.keys.length) return certCache.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error("certs");
  const { keys } = await res.json();
  certCache = { at: Date.now(), keys };
  return keys;
}

async function isAdmin(request, env) {
  // Local `wrangler dev` only: the hostname can never be localhost once deployed.
  if (env.DEV_SKIP_AUTH === "true" && new URL(request.url).hostname === "localhost") return true;

  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return false;
  const [h, p, sig] = token.split(".");
  if (!h || !p || !sig) return false;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(h)));
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
    const now = Math.floor(Date.now() / 1000);
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (header.alg !== "RS256") return false;
    if (!aud.includes(env.ACCESS_AUD)) return false;
    if (payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return false;
    if (typeof payload.exp !== "number" || payload.exp < now) return false;

    const jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    return crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      b64urlToBytes(sig),
      new TextEncoder().encode(`${h}.${p}`)
    );
  } catch {
    return false;
  }
}

/* ---------- gallery list validation ---------- */

function cleanUrl(value, env) {
  if (typeof value !== "string" || value.length > 600) return undefined;
  const base = (env.MEDIA_PUBLIC_URL || "/files").replace(/\/$/, "");
  if (value.startsWith(`${base}/`) && KEY_PATTERN.test(value.slice(base.length + 1))) return value;
  return value.startsWith("https://res.cloudinary.com/") ? value : undefined;
}

const str = (v, max) => (typeof v === "string" && v.length <= max ? v : undefined);
const num = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined);

function cleanItem(raw, env) {
  if (!raw || typeof raw !== "object") return null;
  const url = cleanUrl(raw.url, env);
  const id = str(raw.id, 80);
  if (!url || !id) return null;
  return {
    id,
    url,
    kind: raw.kind === "video" ? "video" : "image",
    category: CATEGORIES.includes(raw.category) ? raw.category : undefined,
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

/* ---------- handlers ---------- */

async function getGallery(env) {
  const obj = await env.MEDIA.get(GALLERY_KEY);
  const items = obj ? (await obj.json()).items ?? [] : [];
  return json({ items }, 200, {
    // Guests get a cached copy; owner edits show within about a minute.
    "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
  });
}

async function putGallery(request, env) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) return json({ error: "Invalid gallery data." }, 400);
  if (body.items.length > MAX_ITEMS) {
    return json({ error: `The gallery holds at most ${MAX_ITEMS} items.` }, 400);
  }
  const items = body.items.map((i) => cleanItem(i, env)).filter(Boolean);
  if (new Set(items.map((i) => i.id)).size !== items.length) {
    return json({ error: "Duplicate items in the gallery." }, 400);
  }
  await env.MEDIA.put(GALLERY_KEY, JSON.stringify({ items, savedAt: new Date().toISOString() }), {
    httpMetadata: { contentType: "application/json", cacheControl: "no-store" },
  });
  return json({ ok: true, count: items.length });
}

async function uploadFile(request, env, url) {
  const role = url.searchParams.get("role");
  const rule = ROLES[role];
  if (!rule) return json({ error: "Unknown file role." }, 400);

  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim();
  const ext = rule.types[type];
  if (!ext) return json({ error: "This file type isn't allowed." }, 415);

  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > rule.max) return json({ error: "File is too large." }, 413);

  const buf = await request.arrayBuffer();
  if (!buf.byteLength) return json({ error: "Empty file." }, 400);
  if (buf.byteLength > rule.max) return json({ error: "File is too large." }, 413);
  if (!looksLike(new Uint8Array(buf.slice(0, 16)), type)) {
    return json({ error: "The file content doesn't match its type." }, 415);
  }

  const month = new Date().toISOString().slice(0, 7);
  const suffix = role === "thumb" ? "-thumb" : role === "poster" ? "-poster" : "";
  const key = `gallery/${month}/${crypto.randomUUID()}${suffix}.${ext}`;
  await env.MEDIA.put(key, buf, {
    httpMetadata: {
      contentType: type,
      // Keys are unique per upload, so files can be cached forever.
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
  const base = (env.MEDIA_PUBLIC_URL || "/files").replace(/\/$/, "");
  return json({ key, url: `${base}/${key}` }, 201);
}

/** Serves a stored file with long caching and byte ranges (Safari needs ranges to play video). */
async function serveFile(request, env, key) {
  if (!KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });
  const obj = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");

  // No body means a precondition matched (If-None-Match) or failed (If-Match).
  if (!("body" in obj)) {
    return new Response(null, { status: request.headers.has("If-None-Match") ? 304 : 412, headers });
  }

  let status = 200;
  let length = obj.size;
  if (request.headers.has("Range") && obj.range) {
    const r = obj.range;
    const start = "suffix" in r ? obj.size - r.suffix : r.offset ?? 0;
    length = "suffix" in r ? r.suffix : r.length ?? obj.size - start;
    headers.set("Content-Range", `bytes ${start}-${start + length - 1}/${obj.size}`);
    status = 206;
  }
  headers.set("Content-Length", String(length));
  return new Response(request.method === "HEAD" ? null : obj.body, { status, headers });
}

async function deleteFile(env, key) {
  if (!KEY_PATTERN.test(key)) return json({ error: "Invalid file key." }, 400);
  await env.MEDIA.delete(key);
  return json({ ok: true });
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    const withCors = (res) => {
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    try {
      if (url.pathname === "/api/gallery" && request.method === "GET") {
        return withCors(await getGallery(env));
      }

      if (url.pathname.startsWith("/files/") && (request.method === "GET" || request.method === "HEAD")) {
        if (env.SERVE_FILES !== "true") return new Response("Not found", { status: 404 });
        return serveFile(request, env, decodeURIComponent(url.pathname.slice(7)));
      }

      if (!url.pathname.startsWith("/api/admin/")) {
        // Anything else belongs to the static site.
        if (env.ASSETS && !url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
        return withCors(json({ error: "Not found." }, 404));
      }

      // Writes must come from the site itself (blocks cross-site form posts).
      const origin = request.headers.get("Origin");
      if (!origin || origin !== allowedOrigin(request, env)) {
        return withCors(json({ error: "Forbidden origin." }, 403));
      }
      if (!(await isAdmin(request, env))) return withCors(json({ error: "Not signed in." }, 401));

      if (url.pathname === "/api/admin/gallery" && request.method === "PUT") {
        return withCors(await putGallery(request, env));
      }
      if (url.pathname === "/api/admin/media" && request.method === "POST") {
        return withCors(await uploadFile(request, env, url));
      }
      if (url.pathname.startsWith("/api/admin/media/") && request.method === "DELETE") {
        return withCors(await deleteFile(env, decodeURIComponent(url.pathname.slice(17))));
      }
      return withCors(json({ error: "Not found." }, 404));
    } catch (err) {
      console.error(err);
      return withCors(json({ error: "Something went wrong. Try again." }, 500));
    }
  },
};

export default worker;
