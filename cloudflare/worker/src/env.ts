export interface Env {
  ASSETS: Fetcher;
  MEDIA: R2Bucket;
  DB: D1Database;

  /** "/files": stored file links carry no hostname. */
  MEDIA_PUBLIC_URL?: string;
  SERVE_FILES?: string;

  /** Comma-separated list of the only emails allowed to sign in. */
  ADMIN_EMAILS: string;
  /** 32+ random characters (secret). */
  BETTER_AUTH_SECRET: string;
  /** Optional; defaults to the request's own address. */
  BETTER_AUTH_URL?: string;

  /** Resend API key (secret). Without it, emails are only logged. */
  RESEND_API_KEY?: string;
  /** e.g. "Saanj Admin <login@yourdomain>"; defaults to Resend's test sender. */
  EMAIL_FROM?: string;
  /** Turnstile secret (secret). Required outside localhost: without it the admin stays closed. */
  TURNSTILE_SECRET_KEY?: string;
  /** Turnstile site key (public), for the bot check shown before the login page. */
  TURNSTILE_SITE_KEY?: string;

  /** Cloudflare rate limiters (optional): sign-in surfaces, and the signed-in admin API. */
  AUTH_LIMITER?: RateLimit;
  API_LIMITER?: RateLimit;

  ALLOWED_ORIGIN?: string;
}

export function allowedEmails(env: Env) {
  return (env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedEmail(env: Env, email?: string | null) {
  return Boolean(email) && allowedEmails(env).includes(String(email).trim().toLowerCase());
}

export function clientIp(request: Request) {
  // Set by Cloudflare's edge; a visitor can't fake it.
  return request.headers.get("cf-connecting-ip") ?? "";
}

/**
 * The visitor's network, for limits and lockouts. One IPv6 connection owns a whole /64 (billions
 * of addresses), so counting single addresses would let an attacker start fresh on every try.
 */
export function clientNetwork(request: Request) {
  const ip = clientIp(request);
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return `${groups.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":")}::/64`;
}
