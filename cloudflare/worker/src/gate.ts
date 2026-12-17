/**
 * The admin "door": everything a visitor who isn't signed in has to get through.
 *
 * 1. Rate limits per IP (Cloudflare's in-memory limiter, if bound): floods stop before any database work.
 * 2. Strikes per IP, kept in D1: a wrong email, a failed bot check or a failed sign-in each add one.
 *    After 5, the IP waits 5, 10, 20 ... minutes (up to 6 hours) before it can even see the login page.
 * 3. A bot check (Turnstile) before the login page or any sign-in API is reachable. Passing it gives
 *    a signed cookie for 2 hours.
 */
import type { Env } from "./env";
import { clientIp } from "./env";

export const GATE_TTL_MS = 2 * 60 * 60 * 1000;
const FREE_STRIKES = 5;
const MAX_LOCK_MIN = 6 * 60;
const STRIKE_MEMORY_MS = 24 * 60 * 60 * 1000;

const isLocalHost = (request: Request) => new URL(request.url).hostname === "localhost";
const gateCookieName = (request: Request) => (isLocalHost(request) ? "saanj_gate" : "__Host-saanj_gate");

/* ---------- rate limits (in-memory, per Cloudflare location) ---------- */

/** true = allowed. Without the binding (local tests), always allowed. */
export async function withinLimit(limiter: RateLimit | undefined, key: string) {
  if (!limiter) return true;
  try {
    return (await limiter.limit({ key })).success;
  } catch {
    return true;
  }
}

/* ---------- strikes per IP ---------- */

const ipKey = (request: Request) => `ip:${clientIp(request) || "unknown"}`;

/** How long this IP must still wait, in ms (0 = free to go). */
export async function ipLockedFor(env: Env, request: Request) {
  const row = await env.DB.prepare("SELECT locked_until FROM login_attempt WHERE email = ?")
    .bind(ipKey(request))
    .first<{ locked_until: number }>();
  return Math.max(0, (row?.locked_until ?? 0) - Date.now());
}

/** One strike against this IP. Strikes are forgotten after a quiet day. */
export async function strike(env: Env, request: Request) {
  const now = Date.now();
  const row = await env.DB.prepare(
    `INSERT INTO login_attempt (email, failures, locked_until, updated_at) VALUES (?1, 1, 0, ?2)
     ON CONFLICT(email) DO UPDATE SET
       failures = CASE WHEN updated_at < ?2 - ?3 THEN 1 ELSE failures + 1 END,
       updated_at = ?2
     RETURNING failures`
  )
    .bind(ipKey(request), now, STRIKE_MEMORY_MS)
    .first<{ failures: number }>();
  const n = row?.failures ?? 1;
  if (n >= FREE_STRIKES) {
    const minutes = Math.min(5 * 2 ** (n - FREE_STRIKES), MAX_LOCK_MIN);
    await env.DB.prepare("UPDATE login_attempt SET locked_until = ? WHERE email = ?")
      .bind(now + minutes * 60_000, ipKey(request))
      .run();
  }
  return n;
}

export const clearStrikes = (env: Env, request: Request) =>
  env.DB.prepare("DELETE FROM login_attempt WHERE email = ?").bind(ipKey(request)).run();

/** Counts sign-in codes sent to one email in the last hour (all IPs together). */
export async function countCodeSent(env: Env, email: string) {
  const now = Date.now();
  const row = await env.DB.prepare(
    `INSERT INTO login_attempt (email, failures, locked_until, updated_at) VALUES (?1, 1, 0, ?2)
     ON CONFLICT(email) DO UPDATE SET
       failures = CASE WHEN updated_at < ?2 - 3600000 THEN 1 ELSE failures + 1 END,
       updated_at = CASE WHEN updated_at < ?2 - 3600000 THEN ?2 ELSE updated_at END
     RETURNING failures`
  )
    .bind(`otp:${email}`, now)
    .first<{ failures: number }>();
  return row?.failures ?? 1;
}

export function waitMessage(ms: number) {
  const minutes = Math.ceil(ms / 60_000);
  return minutes >= 60
    ? `Too many attempts from this network. Try again in about ${Math.ceil(minutes / 60)} hour${minutes >= 120 ? "s" : ""}.`
    : `Too many attempts from this network. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

/* ---------- signed gate cookie ---------- */

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function sign(env: Env, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`gate:${env.BETTER_AUTH_SECRET}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

async function uaHash(request: Request) {
  return b64url(await crypto.subtle.digest("SHA-256", enc.encode(request.headers.get("User-Agent") ?? ""))).slice(0, 16);
}

function readCookie(request: Request, name: string) {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return "";
}

/** True if this browser passed the bot check in the last 2 hours. */
export async function hasGate(env: Env, request: Request) {
  if (!env.TURNSTILE_SECRET_KEY && isLocalHost(request)) return true; // local development only
  const [exp, sig] = readCookie(request, gateCookieName(request)).split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = await sign(env, `${exp}|${await uaHash(request)}`);
  // Constant-time compare.
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

async function gateCookie(env: Env, request: Request) {
  const exp = Date.now() + GATE_TTL_MS;
  const value = `${exp}.${await sign(env, `${exp}|${await uaHash(request)}`)}`;
  const secure = isLocalHost(request) ? "" : "; Secure";
  return `${gateCookieName(request)}=${value}; Path=/; Max-Age=${GATE_TTL_MS / 1000}; HttpOnly; SameSite=Strict${secure}`;
}

/** Any Better Auth session cookie present? (Cheap check before touching the database.) */
export const hasSessionCookie = (request: Request) =>
  /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/.test(request.headers.get("Cookie") ?? "");

/* ---------- Turnstile ---------- */

async function verifyTurnstile(env: Env, request: Request, token: string) {
  if (!env.TURNSTILE_SECRET_KEY || !token || token.length > 4096) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET_KEY);
  form.append("response", token);
  const ip = clientIp(request);
  if (ip) form.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const out = (await res.json()) as { success?: boolean; hostname?: string; action?: string };
    return Boolean(out.success) && out.hostname === new URL(request.url).hostname && out.action === "admin-gate";
  } catch {
    return false;
  }
}

/** POST /api/gate { token }: checks the bot test and hands out the gate cookie. */
export async function passGate(env: Env, request: Request) {
  const body = (await request.json().catch(() => null)) as { token?: unknown } | null;
  const ok = await verifyTurnstile(env, request, typeof body?.token === "string" ? body.token : "");
  if (!ok) {
    await strike(env, request);
    return Response.json({ error: "The security check failed. Reload the page and try again." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ ok: true }, { headers: { "Set-Cookie": await gateCookie(env, request), "Cache-Control": "no-store" } });
}

/* ---------- the page shown instead of the login screen ---------- */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A small page with only the bot check. The real login page loads after it passes. */
export function gatePage(env: Env, message = "", status = 403) {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const siteKey = env.TURNSTILE_SITE_KEY ?? "";
  const body = message
    ? `<p class="msg">${esc(message)}</p>`
    : siteKey
      ? `<p>Checking your browser before continuing.</p><div id="ts"></div><p class="msg" id="err" hidden></p>`
      : `<p class="msg">Sign-in isn't available right now.</p>`;
  const script = !message && siteKey
    ? `<script nonce="${nonce}">
window.onTs = function () {
  var box = document.getElementById("ts");
  // The widget needs 300px; very narrow phones get the compact (square) version.
  turnstile.render(box, { sitekey: ${JSON.stringify(siteKey)}, action: "admin-gate", theme: "light",
    size: box.clientWidth >= 300 ? "flexible" : "compact",
    callback: function (token) {
      fetch("/api/gate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: token }) })
        .then(function (r) { if (r.ok) location.reload(); else return r.json().then(function (d) { throw new Error(d.error); }); })
        .catch(function (e) { var el = document.getElementById("err"); el.textContent = e.message || "Something went wrong."; el.hidden = false; });
    } });
};
</script><script nonce="${nonce}" src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTs&render=explicit" async defer></script>`
    : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Saanj</title>
<style nonce="${nonce}">*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#f6f1e9;color:#2b1d14;font:16px/1.5 system-ui,sans-serif;padding:16px}
main{max-width:400px;width:100%;background:#ede3d5;border:1px solid #d9cbb7;border-radius:12px;padding:28px 20px}
@media (min-width:480px){main{padding:28px}}
h1{font:400 26px/1.2 Georgia,serif;margin:0 0 8px}p{margin:0 0 16px;color:#5c4a3b}.msg{color:#9a3412;font-weight:600}#ts{min-height:65px;width:100%}</style>
</head><body><main><h1>One moment</h1>${body}</main>${script}</body></html>`;
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin",
      "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}' https://challenges.cloudflare.com; style-src 'nonce-${nonce}'; frame-src https://challenges.cloudflare.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
    },
  });
}
