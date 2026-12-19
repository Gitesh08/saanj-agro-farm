/**
 * Saanj Worker: serves the static site (out/) and these routes:
 *
 * Public
 *   GET  /api/gallery                     gallery list for guests
 *   GET  /files/<key>                     photos and videos from R2
 *   POST /api/login/backup                email code + recovery code sign-in
 *   /api/auth/*                           Better Auth (only the endpoints listed below)
 * Admin only (signed in, allowed email, setup finished)
 *   GET  /api/admin/account               email, passkeys, recovery codes left
 *   POST /api/admin/account/recovery-codes
 *   POST /api/admin/media?role=...        upload one file
 *   DELETE /api/admin/media/<key>
 *   PUT  /api/admin/gallery
 *   GET  /api/admin/sync                  version number, polled to keep devices in step
 *   GET  /api/admin/data                  bookings + package prices
 *   POST /api/admin/bookings · PATCH|DELETE /api/admin/bookings/<id>
 *   PUT  /api/admin/packages
 * Public (also)
 *   GET  /api/packages                    package prices for the website
 */
import type { Env } from "./env";
import { allowedEmails, clientNetwork, isAllowedEmail } from "./env";
import { createAuth, type Auth } from "./auth";
import { accountState, getAdmin, isFresh, type AdminSession } from "./guard";
import { createRecoveryCodes, handleBackupSignIn } from "./backup";
import { audit } from "./audit";
import { sendAlert } from "./email";
import { json } from "./http";
import { deleteFile, getGallery, putGallery, serveFile, uploadFile } from "./media";
import { API_POLICY, BASE_HEADERS, FILE_POLICY, inlineScriptHashes, pagePolicy } from "./security";
import * as data from "./data";
import {
  clearStrikes,
  codesSent,
  countCodeSent,
  gatePage,
  hasGate,
  hasSessionCookie,
  ipLockedFor,
  passGate,
  strike,
  waitMessage,
  withinLimit,
} from "./gate";

/** The only Better Auth endpoints reachable from outside. Everything else is 404. */
const AUTH_ALLOWED = new Set([
  "/api/auth/get-session",
  "/api/auth/sign-out",
  "/api/auth/revoke-sessions",
  "/api/auth/email-otp/send-verification-otp",
  "/api/auth/passkey/generate-authenticate-options",
  "/api/auth/passkey/verify-authentication",
  "/api/auth/passkey/generate-register-options",
  "/api/auth/passkey/verify-registration",
  "/api/auth/passkey/list-user-passkeys",
  "/api/auth/passkey/delete-passkey",
]);

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

async function readJson(res: Response) {
  try {
    return (await res.clone().json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function handleAuth(request: Request, env: Env, auth: Auth, path: string) {
  if (!AUTH_ALLOWED.has(path)) return json({ error: "Not found." }, 404);

  let codeFor = "";
  // Codes go to the admin email only. Any other email is refused here and counts as a strike.
  if (path === "/api/auth/email-otp/send-verification-otp") {
    const body = (await request.clone().json().catch(() => null)) as { email?: unknown } | null;
    const email = String(body?.email ?? "").trim().toLowerCase();
    if (!isAllowedEmail(env, email)) {
      await strike(env, request);
      await audit(env, request, { action: "sign_in.failed", detail: { method: "email_code", reason: "not_admin_email" } });
      return json({ error: "This email can't sign in here." }, 403);
    }
    if ((await codesSent(env, email)) >= 8) {
      return json({ error: "Too many codes were sent to this email in the last hour. Try again later." }, 429);
    }
    codeFor = email;
  }

  // Adding a passkey: needs a signed-in admin, and a recent sign-in once one passkey exists,
  // so a stolen session cookie can't quietly add the attacker's own passkey.
  if (path === "/api/auth/passkey/generate-register-options") {
    const admin = await getAdmin(auth, env, request);
    if (!admin) return json({ error: "Sign in first." }, 401);
    const state = await accountState(env, admin.user.id);
    if (state.passkeys > 0 && !isFresh(admin)) {
      return json({ error: "For safety, sign out and sign in again before adding a passkey.", needsFreshSignIn: true }, 403);
    }
  }

  // Removing a passkey: needs a recent sign-in too, and never the last one, or the owner could
  // lock themselves out.
  if (path === "/api/auth/passkey/delete-passkey") {
    const admin = await getAdmin(auth, env, request);
    if (!admin) return json({ error: "Sign in first." }, 401);
    if (!isFresh(admin)) {
      return json({ error: "For safety, sign out and sign in again before removing a passkey.", needsFreshSignIn: true }, 403);
    }
    const state = await accountState(env, admin.user.id);
    if (state.passkeys <= 1) return json({ error: "You can't remove your only passkey. Add another one first." }, 400);
  }

  // Remember who is signing out before the session disappears.
  const before =
    path === "/api/auth/sign-out" || path === "/api/auth/revoke-sessions"
      ? await getAdmin(auth, env, request)
      : null;

  const res = await auth.handler(request);
  if (codeFor && res.ok) await countCodeSent(env, codeFor);

  if (path === "/api/auth/passkey/verify-authentication") {
    const body = res.ok ? await readJson(res) : null;
    const email = (body?.user as { email?: string } | undefined)?.email;
    await audit(env, request, res.ok
      ? { actor: email, action: "sign_in.passkey" }
      : { action: "sign_in.failed", detail: { method: "passkey", status: res.status } });
    if (res.ok) await clearStrikes(env, request);
    else await strike(env, request);
  } else if (res.ok && path === "/api/auth/passkey/verify-registration") {
    const admin = await getAdmin(auth, env, request);
    await audit(env, request, { actor: admin?.user.email, action: "passkey.added" });
    await sendAlert(env, request, allowedEmails(env), "new passkey added", "A new passkey was added to the admin account. It can now be used to sign in.");
  } else if (res.ok && path === "/api/auth/passkey/delete-passkey") {
    const admin = await getAdmin(auth, env, request);
    await audit(env, request, { actor: admin?.user.email, action: "passkey.removed" });
    await sendAlert(env, request, allowedEmails(env), "passkey removed", "A passkey was removed from the admin account. It can no longer be used to sign in.");
  } else if (res.ok && path === "/api/auth/sign-out") {
    await audit(env, request, { actor: before?.user.email, action: "sign_out" });
  } else if (res.ok && path === "/api/auth/revoke-sessions") {
    await audit(env, request, { actor: before?.user.email, action: "sign_out.everywhere" });
  }
  return res;
}

async function handleAdmin(request: Request, env: Env, admin: AdminSession, url: URL) {
  const { pathname: path } = url;
  const actor = admin.user.email;
  const state = await accountState(env, admin.user.id);

  if (path === "/api/admin/account" && request.method === "GET") {
    return json({ email: actor, sessionFresh: isFresh(admin), ...state });
  }

  if (path === "/api/admin/account/recovery-codes" && request.method === "POST") {
    // First set during setup (right after sign-in); later only with a recent sign-in.
    if (state.recoveryCodesTotal > 0 && !isFresh(admin)) {
      return json({ error: "For safety, sign out and sign in again before creating new codes.", needsFreshSignIn: true }, 403);
    }
    if (state.passkeys === 0) return json({ error: "Add a passkey first." }, 400);
    const codes = await createRecoveryCodes(env, admin.user.id);
    await audit(env, request, { actor, action: "recovery_codes.created", detail: { count: codes.length } });
    if (state.recoveryCodesTotal > 0) {
      await sendAlert(env, request, allowedEmails(env), "new recovery codes created", "A new set of 10 recovery codes was created. The old codes no longer work.");
    }
    return json({ codes });
  }

  // Everything below needs finished setup (a passkey and recovery codes).
  if (!state.setupComplete) return json({ error: "Finish setting up your sign-in first.", needsSetup: true }, 403);

  if (path === "/api/admin/gallery" && request.method === "PUT") {
    const out = await putGallery(request, env);
    if (out.res.ok) await audit(env, request, { actor, action: "gallery.saved", detail: { items: out.count } });
    return out.res;
  }
  if (path === "/api/admin/media" && request.method === "POST") {
    const out = await uploadFile(request, env, url);
    if (out.res.ok) {
      await audit(env, request, { actor, action: "media.uploaded", target: out.key, detail: { role: out.role, bytes: out.bytes } });
    }
    return out.res;
  }
  if (path.startsWith("/api/admin/media/") && request.method === "DELETE") {
    const out = await deleteFile(env, decodeURIComponent(path.slice("/api/admin/media/".length)));
    if (out.res.ok) await audit(env, request, { actor, action: "media.deleted", target: out.key });
    return out.res;
  }

  // Bookings and prices
  if (path === "/api/admin/sync" && request.method === "GET") return data.sync(env);
  if (path === "/api/admin/data" && request.method === "GET") return data.getData(env);
  if (path === "/api/admin/bookings" && request.method === "POST") {
    const out = await data.createBooking(request, env);
    if (out.res.ok) await audit(env, request, { actor, action: "booking.created", target: out.ref });
    return out.res;
  }
  if (path.startsWith("/api/admin/bookings/")) {
    const id = decodeURIComponent(path.slice("/api/admin/bookings/".length));
    if (!/^bk-[\w-]{1,80}$/.test(id)) return json({ error: "Not found." }, 404);
    if (request.method === "PATCH") {
      const out = await data.updateBooking(request, env, id);
      if (out.res.ok) await audit(env, request, { actor, action: "booking.updated", target: out.ref });
      return out.res;
    }
    if (request.method === "DELETE") {
      const out = await data.deleteBooking(env, id);
      if (out.ref) await audit(env, request, { actor, action: "booking.deleted", target: out.ref });
      return out.res;
    }
  }
  if (path === "/api/admin/packages" && request.method === "PUT") {
    const out = await data.savePackages(request, env);
    if (out.res.ok) await audit(env, request, { actor, action: "packages.saved" });
    return out.res;
  }

  return json({ error: "Not found." }, 404);
}

/* ---------- admin pages ---------- */

const isAdminPage = (path: string) =>
  path === "/admin" || path === "/admin.html" || path === "/admin.txt" || path.startsWith("/admin/");

/** "/admin/login/../bookings" in any encoding isn't the login page. */
const hasDots = (path: string) => /(^|[/\\])\.\.([/\\]|$)/.test(path);

/** /admin/login and its files (page, data, router payloads), open to everyone. */
const isLoginPage = (path: string) => !hasDots(path) && /^\/admin\/login(\.html|\.txt|\/.*)?$/.test(path);
/** /admin/setup: any signed-in admin, before setup is finished. */
const isSetupPage = (path: string) => !hasDots(path) && /^\/admin\/setup(\.html|\.txt|\/.*)?$/.test(path);

function safeDecode(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function redirect(to: string) {
  return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "no-store" } });
}

/** Admin pages never get cached, framed or indexed. (harden() adds the rest.) */
function withPageHeaders(res: Response) {
  const out = new Response(res.body, res);
  // ASSETS responses arrive with the public pages' policy from out/_headers, which blocks this
  // page's own scripts and Turnstile. Drop it so harden() sets the admin one.
  out.headers.delete("Content-Security-Policy");
  out.headers.set("Cache-Control", "no-store");
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  out.headers.set("Referrer-Policy", "same-origin");
  return out;
}

/**
 * Security headers on everything the Worker sends. Pages get a Content-Security-Policy that
 * allows exactly the inline scripts they contain (hashed here, from the page itself); the API
 * and files get policies that let nothing run. Responses that set their own policy (the bot
 * check page) keep it. Public pages normally skip the Worker: out/_headers covers those.
 */
async function harden(res: Response, pagePath: string): Promise<Response> {
  const out = new Response(res.body, res);
  for (const [name, value] of Object.entries(BASE_HEADERS)) {
    if (!out.headers.has(name)) out.headers.set(name, value);
  }
  // Other sites can't load admin pages or API answers as images, scripts or frames.
  if (isAdminPage(pagePath) || pagePath.startsWith("/api/")) out.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (out.headers.has("Content-Security-Policy")) return out;
  if ((out.headers.get("Content-Type") ?? "").includes("text/html")) {
    const html = await out.text();
    const kind = isAdminPage(pagePath) ? "admin" : "public";
    const page = new Response(html, out);
    page.headers.delete("Content-Length");
    page.headers.set("Content-Security-Policy", pagePolicy(kind, await inlineScriptHashes(html)));
    return page;
  }
  out.headers.set("Content-Security-Policy", pagePath.startsWith("/files/") ? FILE_POLICY : API_POLICY);
  return out;
}

/**
 * The Worker checks the session before sending any admin page, so the pages themselves are never
 * delivered to someone who isn't signed in. (The data was already protected: every /api/admin call
 * checks the session too.)
 */
async function serveAdminPage(request: Request, env: Env, path: string) {
  if (!(await withinLimit(env.AUTH_LIMITER, `page:${clientNetwork(request)}`))) {
    return gatePage(env, "Too many requests. Wait a minute and try again.", 429);
  }
  if (!isConfigured(env)) return gatePage(env, "Sign-in isn't available right now.", 503);

  // Signed in: straight through (setup first, if it isn't finished).
  const admin = hasSessionCookie(request) ? await getAdmin(createAuth(env, request), env, request) : null;
  if (admin) {
    if (!isLoginPage(path) && !isSetupPage(path)) {
      const state = await accountState(env, admin.user.id);
      if (!state.setupComplete) return redirect("/admin/setup");
    }
    return withPageHeaders(await env.ASSETS.fetch(request));
  }

  // Not signed in: blocked networks wait; everything except the login page goes to login;
  // the login page itself only loads after the bot check.
  const wait = await ipLockedFor(env, request);
  if (wait > 0) return gatePage(env, waitMessage(wait), 429);
  if (!isLoginPage(path)) return redirect("/admin/login");
  if (!(await hasGate(env, request))) return gatePage(env);
  return withPageHeaders(await env.ASSETS.fetch(request));
}

/** Without a real secret and an admin email, the admin stays closed. */
function isConfigured(env: Env) {
  return (env.BETTER_AUTH_SECRET ?? "").length >= 32 && allowedEmails(env).length > 0;
}

/** Biggest accepted request, except photo and video uploads (they have their own limits). */
const MAX_PUBLIC_BODY = 16 * 1024;
const MAX_ADMIN_BODY = 256 * 1024;

/** The request with its body read into memory, or null once it goes over the limit. */
async function capBody(request: Request, max: number): Promise<Request | null> {
  if (!request.body) return request;
  if (Number(request.headers.get("Content-Length") ?? 0) > max) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = (request.body as ReadableStream<Uint8Array>).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    body.set(c, at);
    at += c.byteLength;
  }
  return new Request(request.url, { method: request.method, headers: request.headers, body, cf: request.cf } as RequestInit);
}

const worker: ExportedHandler<Env> = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname !== "localhost") {
      url.protocol = "https:";
      return new Response(null, { status: 308, headers: { Location: url.href } });
    }
    let res: Response;
    try {
      res = await route(request, env);
    } catch (err) {
      console.error(err);
      res = json({ error: "Something went wrong. Try again." }, 500);
    }
    const pagePath = safeDecode(url.pathname).replace(/\/{2,}/g, "/").toLowerCase();
    return harden(res, pagePath);
  },
};

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path.startsWith("/files/") && (request.method === "GET" || request.method === "HEAD")) {
    if (env.SERVE_FILES !== "true") return new Response("Not found", { status: 404 });
    return serveFile(request, env, decodeURIComponent(path.slice("/files/".length)));
  }
  // Same check for /ADMIN/x, //admin/x and %-encoded variants.
  const pagePath = safeDecode(path).replace(/\/{2,}/g, "/").toLowerCase();
  if (isAdminPage(pagePath)) return serveAdminPage(request, env, pagePath);
  if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);

  if (path === "/api/gallery" && request.method === "GET") return getGallery(env);
  if (path === "/api/packages" && request.method === "GET") return data.publicPackages(env);

  // Every change must come from this site itself (blocks cross-site requests).
  if (!SAFE_METHODS.has(request.method)) {
    const origin = request.headers.get("Origin");
    const allowed = env.ALLOWED_ORIGIN || url.origin;
    if (!origin || origin !== allowed) return json({ error: "Forbidden origin." }, 403);
    if (path !== "/api/admin/media") {
      const capped = await capBody(request, path.startsWith("/api/admin/") ? MAX_ADMIN_BODY : MAX_PUBLIC_BODY);
      if (!capped) return json({ error: "Too much data." }, 413);
      request = capped;
    }
  }

  // Fail closed: without a real secret and an admin email, nobody can sign in.
  if (!isConfigured(env)) {
    console.error("Missing BETTER_AUTH_SECRET (32+ characters) or ADMIN_EMAILS in the Worker settings.");
    return json({ error: "Sign-in isn't set up on the server yet." }, 503);
  }
  const auth = createAuth(env, request);

  // Sign-in surfaces: rate limit, then (unless signed in) blocked networks and the bot check.
  if (path.startsWith("/api/auth/") || path.startsWith("/api/login/") || path === "/api/gate") {
    if (!(await withinLimit(env.AUTH_LIMITER, `auth:${clientNetwork(request)}`))) {
      return json({ error: "Too many requests. Wait a minute and try again." }, 429, { "Retry-After": "60" });
    }
    const signedIn = hasSessionCookie(request) && (await getAdmin(auth, env, request));
    if (!signedIn) {
      const wait = await ipLockedFor(env, request);
      if (wait > 0) return json({ error: waitMessage(wait) }, 429, { "Retry-After": String(Math.ceil(wait / 1000)) });
      if (path === "/api/gate") return request.method === "POST" ? passGate(env, request) : json({ error: "Not found." }, 404);
      if (!(await hasGate(env, request))) {
        return json({ error: "Your security check expired. Reload the page.", needsGate: true }, 403);
      }
    } else if (path === "/api/gate") {
      return json({ ok: true });
    }
  }
  if (path.startsWith("/api/admin/") && !(await withinLimit(env.API_LIMITER, `api:${clientNetwork(request)}`))) {
    return json({ error: "Too many requests. Wait a minute and try again." }, 429, { "Retry-After": "60" });
  }

  if (path.startsWith("/api/auth/")) return handleAuth(request, env, auth, path);
  if (path === "/api/login/backup" && request.method === "POST") return handleBackupSignIn(request, env, auth);

  if (path.startsWith("/api/admin/")) {
    const admin = await getAdmin(auth, env, request);
    if (!admin) return json({ error: "Not signed in." }, 401);
    return handleAdmin(request, env, admin, url);
  }
  return json({ error: "Not found." }, 404);
}

export default worker;
