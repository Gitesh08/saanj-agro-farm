import type { Auth } from "./auth";
import type { Env } from "./env";
import { allowedEmails, isAllowedEmail } from "./env";
import { audit } from "./audit";
import { sendAlert } from "./email";
import { json } from "./http";
import { clearStrikes, strike } from "./gate";

/* ---------- recovery codes ---------- */

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L
const CODE_COUNT = 10;

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `${chars.slice(0, 5)}-${chars.slice(5)}`;
}

const normalize = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

async function hashCode(code: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalize(code)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Replaces all recovery codes; returns the new ones (shown to the owner once). */
export async function createRecoveryCodes(env: Env, userId: string) {
  const codes = Array.from({ length: CODE_COUNT }, randomCode);
  const hashes = await Promise.all(codes.map(hashCode));
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM recovery_code WHERE user_id = ?").bind(userId),
    ...hashes.map((h) =>
      env.DB.prepare("INSERT INTO recovery_code (user_id, code_hash, created_at) VALUES (?, ?, ?)").bind(userId, h, now)
    ),
  ]);
  return codes;
}

/* ---------- growing waits per email ---------- */

const FREE_TRIES = 3;
const MAX_WAIT_MIN = 60;

async function lockedFor(env: Env, email: string) {
  const row = await env.DB.prepare("SELECT locked_until FROM login_attempt WHERE email = ?")
    .bind(email)
    .first<{ locked_until: number }>();
  return Math.max(0, (row?.locked_until ?? 0) - Date.now());
}

async function recordFailure(env: Env, request: Request, email: string) {
  const now = Date.now();
  const row = await env.DB.prepare(
    `INSERT INTO login_attempt (email, failures, locked_until, updated_at) VALUES (?1, 1, 0, ?2)
     ON CONFLICT(email) DO UPDATE SET failures = failures + 1, updated_at = ?2
     RETURNING failures`
  )
    .bind(email, now)
    .first<{ failures: number }>();
  const failures = row?.failures ?? 1;
  if (failures >= FREE_TRIES) {
    // 1, 2, 4, 8 ... minutes, capped at an hour. No hard lockout, so an attacker can't block the owner for a day.
    const waitMin = Math.min(2 ** (failures - FREE_TRIES), MAX_WAIT_MIN);
    await env.DB.prepare("UPDATE login_attempt SET locked_until = ? WHERE email = ?")
      .bind(now + waitMin * 60_000, email)
      .run();
  }
  await strike(env, request);
  await audit(env, request, { action: "sign_in.failed", target: email, detail: { method: "backup", failures } });
  // Only for the real admin email: made-up ones must not be able to flood the owner with alerts.
  if (isAllowedEmail(env, email) && (failures === 5 || failures === 10)) {
    await sendAlert(env, request, allowedEmails(env), `${failures} failed sign-in attempts`, `Someone has tried and failed ${failures} times to sign in to the admin with an email code.`);
  }
}

const clearFailures = (env: Env, email: string) =>
  env.DB.prepare("DELETE FROM login_attempt WHERE email = ?").bind(email).run();

/* ---------- backup sign-in: email code + recovery code ---------- */

/** A plain email address. No ":" allowed, so it can never match the "ip:" or "otp:" rows. */
const EMAIL = /^[^\s@:]{1,64}@[^\s@:]{1,190}$/;

const GENERIC_FAIL = "That didn't work. Check the code from your email and your recovery code.";

/**
 * POST /api/login/backup  { email, otp, recoveryCode? }
 *
 * The plain Better Auth email-code sign-in is blocked at the router; this is the
 * only way to use an email code. Once recovery codes exist, one is required too,
 * so access to the Gmail account alone is never enough.
 */
export async function handleBackupSignIn(request: Request, env: Env, auth: Auth) {
  const body = (await request.json().catch(() => null)) as
    | { email?: string; otp?: string; recoveryCode?: string }
    | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  const otp = String(body?.otp ?? "").trim();
  const recovery = String(body?.recoveryCode ?? "").trim();
  if (!EMAIL.test(email) || !/^\d{6}$/.test(otp)) return json({ error: GENERIC_FAIL }, 400);

  const wait = await lockedFor(env, email);
  if (wait > 0) {
    const minutes = Math.ceil(wait / 60_000);
    return json({ error: `Too many tries. Wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.` }, 429, {
      "Retry-After": String(Math.ceil(wait / 1000)),
    });
  }

  if (!isAllowedEmail(env, email)) {
    await recordFailure(env, request, email);
    return json({ error: GENERIC_FAIL }, 401);
  }

  const existing = await env.DB.prepare(
    `SELECT u.id AS id,
            (SELECT COUNT(*) FROM recovery_code r WHERE r.user_id = u.id) AS codes
     FROM user u WHERE u.email = ?`
  )
    .bind(email)
    .first<{ id: string; codes: number }>();

  let recoveryRowId: number | null = null;
  if (existing && existing.codes > 0) {
    // Same generic error as every other failure, so the response never reveals the admin email.
    if (!recovery) {
      await recordFailure(env, request, email);
      return json({ error: GENERIC_FAIL }, 401);
    }
    const hit = await env.DB.prepare(
      "SELECT id FROM recovery_code WHERE user_id = ? AND code_hash = ? AND used_at IS NULL"
    )
      .bind(existing.id, await hashCode(recovery))
      .first<{ id: number }>();
    if (!hit) {
      await recordFailure(env, request, email);
      return json({ error: GENERIC_FAIL }, 401);
    }
    recoveryRowId = hit.id;
  }

  const res = (await auth.api.signInEmailOTP({
    body: { email, otp },
    headers: request.headers,
    asResponse: true,
  })) as Response;

  if (!res.ok) {
    await recordFailure(env, request, email);
    return json({ error: GENERIC_FAIL }, 401);
  }

  if (recoveryRowId !== null) {
    await env.DB.prepare("UPDATE recovery_code SET used_at = ? WHERE id = ?").bind(Date.now(), recoveryRowId).run();
  }
  await clearFailures(env, email);
  await clearStrikes(env, request);

  const firstSetup = recoveryRowId === null;
  await audit(env, request, {
    actor: email,
    action: firstSetup ? "sign_in.first_setup" : "sign_in.backup",
    detail: { method: "email_code" },
  });
  if (!firstSetup) {
    await sendAlert(env, request, allowedEmails(env), "backup sign-in used", "Someone signed in to the admin with an email code and a recovery code. That recovery code can't be used again.");
  }

  const out = json({ ok: true, firstSetup });
  for (const c of res.headers.getSetCookie()) out.headers.append("Set-Cookie", c);
  return out;
}
