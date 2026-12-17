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

  /** Local development only (ignored unless the host is localhost). */
  DEV_SKIP_AUTH?: string;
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
