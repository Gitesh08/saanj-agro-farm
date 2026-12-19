import type { Auth } from "./auth";
import type { Env } from "./env";
import { isAllowedEmail } from "./env";

/** Sensitive changes (adding a passkey, new recovery codes) need a recent sign-in. */
export const FRESH_SESSION_MS = 15 * 60 * 1000;

/** Sessions renew while in use, but never past this, so a stolen cookie can't live forever. */
const MAX_SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export type AdminSession = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

/** The signed-in admin, or null. Re-checks the email allowlist on every call. */
export async function getAdmin(auth: Auth, env: Env, request: Request): Promise<AdminSession | null> {
  const res = await auth.api.getSession({ headers: request.headers });
  if (!res || !isAllowedEmail(env, res.user.email)) return null;
  if (Date.now() - new Date(res.session.createdAt).getTime() > MAX_SESSION_MS) return null;
  return res;
}

export const isFresh = (s: AdminSession) =>
  Date.now() - new Date(s.session.createdAt).getTime() < FRESH_SESSION_MS;

export async function accountState(env: Env, userId: string) {
  const row = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM passkey WHERE user_id = ?1) AS passkeys,
       (SELECT COUNT(*) FROM recovery_code WHERE user_id = ?1) AS codes_total,
       (SELECT COUNT(*) FROM recovery_code WHERE user_id = ?1 AND used_at IS NULL) AS codes_left`
  )
    .bind(userId)
    .first<{ passkeys: number; codes_total: number; codes_left: number }>();
  const passkeys = row?.passkeys ?? 0;
  const codesTotal = row?.codes_total ?? 0;
  return {
    passkeys,
    recoveryCodesLeft: row?.codes_left ?? 0,
    recoveryCodesTotal: codesTotal,
    // Admin tools unlock only after a passkey and recovery codes exist.
    setupComplete: passkeys > 0 && codesTotal > 0,
  };
}
