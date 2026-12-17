/**
 * Security headers for every response, shared by the Worker (admin pages, API, files) and by
 * scripts/security-headers.mjs, which writes out/_headers for the public pages that Cloudflare
 * serves without running the Worker. One source, so the two can never drift apart.
 *
 * No imports and type-only TypeScript, so Node can load this file directly at build time.
 */

/** Sent with every response. */
export const BASE_HEADERS: Record<string, string> = {
  // HTTPS only, for two years, including subdomains.
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  // Other sites see only "saanj-agro-farm...workers.dev", never the page path.
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // Features this site never uses are switched off for it and for anything it embeds.
  "Permissions-Policy":
    "accelerometer=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), usb=(), browsing-topics=()",
  // Pages opened from this site (WhatsApp, Instagram links) can't reach back into it.
  "Cross-Origin-Opener-Policy": "same-origin",
  // No other site can show these pages in a frame (clickjacking). CSP frame-ancestors says
  // the same for modern browsers; this covers old ones.
  "X-Frame-Options": "DENY",
};

/** The only outside places a page may load from. Everything else is blocked. */
const SOURCES = {
  fonts: { css: "https://fonts.googleapis.com", files: "https://fonts.gstatic.com" },
  images: ["https://res.cloudinary.com", "https://lh3.googleusercontent.com"],
  video: ["https://res.cloudinary.com"],
  /** The map and the Instagram reels on the home page. */
  publicFrames: ["https://www.google.com", "https://maps.google.com", "https://www.instagram.com"],
  /** Cloudflare Turnstile, the admin's bot check. */
  turnstile: "https://challenges.cloudflare.com",
};

export type PageKind = "public" | "admin";

/**
 * Content-Security-Policy for an HTML page. Scripts are allowed only from this site, plus the
 * exact inline scripts the page was built with (by their SHA-256 hash), so an injected script
 * can never run, even if some text on the page were tampered with.
 */
export function pagePolicy(kind: PageKind, scriptHashes: string[]): string {
  const admin = kind === "admin";
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", ...scriptHashes.map((h) => `'sha256-${h}'`), ...(admin ? [SOURCES.turnstile] : [])]],
    // Inline style attributes are needed by React and the animations; inline <style> blocks
    // and outside stylesheets other than Google Fonts are not allowed. Browsers that know
    // style-src-elem/-attr use those; plain style-src is only the fallback for older ones.
    ["style-src", ["'self'", "'unsafe-inline'", SOURCES.fonts.css]],
    ["style-src-elem", ["'self'", SOURCES.fonts.css]],
    ["style-src-attr", ["'unsafe-inline'"]],
    ["font-src", ["'self'", SOURCES.fonts.files]],
    ["img-src", ["'self'", "data:", "blob:", ...SOURCES.images]],
    ["media-src", ["'self'", "blob:", ...SOURCES.video]],
    ["connect-src", ["'self'", ...(admin ? [SOURCES.turnstile] : [])]],
    ["frame-src", admin ? [SOURCES.turnstile] : SOURCES.publicFrames],
    ["worker-src", ["'self'", "blob:"]],
    ["manifest-src", ["'self'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["frame-ancestors", ["'none'"]],
    ["upgrade-insecure-requests", []],
  ];
  return directives.map(([name, values]) => [name, ...values].join(" ")).join("; ");
}

/** For JSON and other non-page responses: nothing may run or load if one is opened directly. */
export const API_POLICY = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/** For photos and videos from /files: viewable on their own, nothing else, sandboxed. */
export const FILE_POLICY =
  "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox";

/** Script types that browsers run (and CSP governs). JSON data blocks are not scripts. */
const RUNNABLE = /^(|text\/javascript|application\/javascript|module)$/i;

/** Base64 SHA-256 of every inline script in the page, in the form CSP expects. */
export async function inlineScriptHashes(html: string): Promise<string[]> {
  const hashes = new Set<string>();
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1] ?? "").trim();
    if (!RUNNABLE.test(type)) continue;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(m[2]));
    hashes.add(btoa(String.fromCharCode(...new Uint8Array(digest))));
  }
  return [...hashes].sort();
}
