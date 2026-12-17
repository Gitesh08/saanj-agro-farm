import type { Env } from "./env";
import { clientIp } from "./env";

export type AuditAction =
  | "sign_in.passkey"
  | "sign_in.backup"
  | "sign_in.first_setup"
  | "sign_in.failed"
  | "sign_out"
  | "sign_out.everywhere"
  | "passkey.added"
  | "passkey.removed"
  | "recovery_codes.created"
  | "media.uploaded"
  | "media.deleted"
  | "gallery.saved"
  | "booking.created"
  | "booking.updated"
  | "booking.deleted"
  | "packages.saved";

/**
 * Writes one row to the append-only audit log. Never pass secrets, codes or
 * ID numbers in `detail`. Failures are logged but never block the action.
 */
export async function audit(
  env: Env,
  request: Request,
  entry: { actor?: string | null; action: AuditAction; target?: string; detail?: Record<string, unknown> }
) {
  try {
    await env.DB.prepare(
      "INSERT INTO audit_log (at, actor, action, target, detail, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        Date.now(),
        entry.actor ?? null,
        entry.action,
        entry.target ?? null,
        entry.detail ? JSON.stringify(entry.detail).slice(0, 2000) : null,
        clientIp(request) || null,
        (request.headers.get("user-agent") ?? "").slice(0, 300) || null
      )
      .run();
  } catch (err) {
    console.error("audit write failed", err);
  }
}
