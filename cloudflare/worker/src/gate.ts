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
import { clientIp, clientNetwork } from "./env";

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

const ipKey = (request: Request) => `ip:${clientNetwork(request) || "unknown"}`;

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

/** Sign-in codes sent to one email in the last hour (all IPs together). */
export async function codesSent(env: Env, email: string) {
  const row = await env.DB.prepare("SELECT failures FROM login_attempt WHERE email = ? AND updated_at >= ?")
    .bind(`otp:${email}`, Date.now() - 3600000)
    .first<{ failures: number }>();
  return row?.failures ?? 0;
}

/** Counts one sent code. Called only after a code went out, so failed captchas can't use up the limit. */
export async function countCodeSent(env: Env, email: string) {
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO login_attempt (email, failures, locked_until, updated_at) VALUES (?1, 1, 0, ?2)
     ON CONFLICT(email) DO UPDATE SET
       failures = CASE WHEN updated_at < ?2 - 3600000 THEN 1 ELSE failures + 1 END,
       updated_at = CASE WHEN updated_at < ?2 - 3600000 THEN ?2 ELSE updated_at END`
  )
    .bind(`otp:${email}`, now)
    .run();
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
    return Response.json({ error: "The browser check didn't go through." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ ok: true }, { headers: { "Set-Cookie": await gateCookie(env, request), "Cache-Control": "no-store" } });
}

/* ---------- the page shown instead of the login screen ---------- */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A small page with only the bot check. The real login page loads after it passes. */
export function gatePage(env: Env, message = "", status = 403) {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const siteKey = env.TURNSTILE_SITE_KEY ?? "";
  const live = !message && Boolean(siteKey);
  const note = message || (siteKey ? "" : "Sign-in isn't available right now.");
  const body = live
    ? `<div id="ts"></div>
<div id="st" class="st wait" role="status" aria-live="polite"><span class="ic" aria-hidden="true"></span><span id="stt">Checking your browser…</span><button type="button" id="retry" hidden>Try again</button></div>
<noscript><div class="st err"><span class="ic" aria-hidden="true"></span><span>Turn on JavaScript to continue.</span></div></noscript>`
    : `<div class="st err" role="alert"><span class="ic" aria-hidden="true"></span><span>${esc(note)}</span></div>`;
  // Cloudflare's box stays hidden unless it needs a tap. Our own status line says what is going on,
  // so the page looks the same on every screen. The box is 300px wide, or a 150px square below that.
  const script = live
    ? `<script nonce="${nonce}">
(function () {
  var box = document.getElementById("ts"), st = document.getElementById("st"),
      txt = document.getElementById("stt"), btn = document.getElementById("retry"),
      id = null, size = null, done = false;
  function show(kind, msg) { st.className = "st " + kind; txt.textContent = msg; btn.hidden = kind !== "err"; box.classList.toggle("tap", kind === "tap"); }
  function fits() { return box.clientWidth >= 300 ? "flexible" : "compact"; }
  function render() {
    if (id !== null) { try { turnstile.remove(id); } catch (e) {} id = null; }
    size = fits();
    box.classList.toggle("c", size === "compact");
    show("wait", "Checking your browser…");
    id = turnstile.render(box, { sitekey: ${JSON.stringify(siteKey)}, action: "admin-gate", theme: "light",
      size: size, appearance: "interaction-only",
      "before-interactive-callback": function () { show("tap", "Tap the box above to continue."); },
      "after-interactive-callback": function () { show("wait", "Checking your browser…"); },
      "error-callback": function () { show("err", "The browser check didn't finish."); return true; },
      "unsupported-callback": function () { show("err", "This browser can't run the check. Try Chrome or Safari."); },
      callback: function (token) {
        show("wait", "Opening sign-in…");
        fetch("/api/gate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: token }) })
          .then(function (r) { if (r.ok) { done = true; location.reload(); } else return r.json().then(function (d) { throw new Error(d.error); }); })
          .catch(function (e) { show("err", (e && e.message) || "Something went wrong."); });
      } });
  }
  btn.onclick = function () { if (window.turnstile) render(); else location.reload(); };
  window.onTs = function () {
    render();
    // Rotating a phone can change which size fits.
    if (window.ResizeObserver) new ResizeObserver(function () { if (!done && fits() !== size) render(); }).observe(box);
  };
  setTimeout(function () { if (!window.turnstile) show("err", "The browser check couldn't load. Check your connection."); }, 15000);
})();
</script><script nonce="${nonce}" src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTs&render=explicit" async defer></script>`
    : "";
  const css = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:#F7F2EA;color:#231B15;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
padding:max(24px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
main{width:100%;max-width:448px;min-width:0;background:#EDE4D5;border:1px solid rgba(100,86,74,.2);border-radius:12px;padding:24px 16px}
.head{border-bottom:1px solid rgba(100,86,74,.15);padding-bottom:20px;margin-bottom:24px}
.brand{margin:0 0 4px;font-size:11px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#C85A32}
h1{margin:0;font:400 30px/1.15 Georgia,"Times New Roman",serif;letter-spacing:-.01em}
.lede{margin:6px 0 0;font-size:14px;color:#64564A}
#ts{width:100%}#ts.c{display:flex;justify-content:center}#ts.tap{margin-bottom:8px}
.st{display:flex;flex-wrap:wrap;align-items:center;gap:10px;min-height:44px;padding:8px 14px;border-radius:8px;background:#F7F2EA;font-size:14px;line-height:1.35}
.st span:not(.ic){flex:1 1 9rem;min-width:0}
.ic{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:spin .8s linear infinite}
.tap .ic,.err .ic{width:10px;height:10px;margin:0 4px;border:0;animation:none;background:#C85A32}
.st.err{background:#ffdad6;color:#93000a}.err .ic{background:#ba1a1a}
button{flex:none;margin:-6px -8px -6px auto;padding:8px 10px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;font-size:13px;font-weight:600;text-decoration:underline;text-underline-offset:2px;cursor:pointer;transition:background-color .15s}
button:hover{background:rgba(186,26,26,.1)}button:focus-visible{outline:2px solid #ba1a1a;outline-offset:1px}
.back{font-size:13px;color:#64564A;text-decoration:none;padding:8px}.back:hover{color:#231B15}.back:focus-visible{outline:2px solid #C85A32;border-radius:4px}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.ic{animation-duration:2.4s}}
@media (min-width:360px){body{padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}main{padding:24px 20px}}
@media (min-width:640px){main{padding:32px}h1{font-size:34px}}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#F7F2EA"><title>One moment · Saanj</title>
<style nonce="${nonce}">${css}</style>
</head><body><main><div class="head"><p class="brand">Saanj Agro Tourism Resort</p><h1>One moment</h1>
${live ? `<p class="lede">A quick check that you're a person, then the owner sign-in opens.</p>` : ""}</div>
${body}</main><a class="back" href="/">← Back to the resort website</a>${script}</body></html>`;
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
