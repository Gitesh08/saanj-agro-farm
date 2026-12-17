"use client";

/**
 * Owner sign-in and account calls, talking to the Cloudflare Worker.
 * Sessions are HttpOnly cookies set by the Worker, so nothing secret is kept in the browser.
 *
 * Live mode is on when NEXT_PUBLIC_MEDIA_API is set (the production build).
 * Without it (plain `next dev`), the admin keeps the old demo sign-in.
 */
import { useSyncExternalStore } from "react";
import { createAuthClient } from "better-auth/client";
import { passkeyClient } from "@better-auth/passkey/client";

const API = process.env.NEXT_PUBLIC_MEDIA_API ?? "";
export const AUTH_LIVE = Boolean(API);
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

export interface Account {
  email: string;
  sessionFresh: boolean;
  passkeys: number;
  recoveryCodesLeft: number;
  recoveryCodesTotal: number;
  setupComplete: boolean;
}

export interface PasskeyInfo {
  id: string;
  name?: string | null;
  deviceType?: string;
  createdAt?: string;
}

let client: ReturnType<typeof makeClient> | null = null;
function makeClient() {
  return createAuthClient({
    baseURL: `${window.location.origin}${API}/auth`,
    plugins: [passkeyClient()],
  });
}
function auth() {
  client ??= makeClient();
  return client;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      credentials: "include",
      ...init,
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError("No connection. Check the internet and try again.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  // The 2-hour bot-check pass ran out: reloading shows the check again.
  if (res.status === 403 && data.needsGate) window.location.reload();
  if (!res.ok) {
    const message = String(data.error || data.message || `Something went wrong (${res.status}).`);
    throw new ApiError(message, res.status, data);
  }
  return data as T;
}

/** The signed-in owner, or null when not signed in. */
export async function getAccount(): Promise<Account | null> {
  try {
    return await call<Account>("/admin/account");
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

/* ---------- Passkeys ---------- */

const CANCELLED = new Set(["AUTH_CANCELLED", "ERROR_CEREMONY_ABORTED", "NotAllowedError"]);

function errCode(error: object) {
  return "code" in error ? String(error.code) : "";
}

export function passkeysSupported() {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

const noSubscribe = () => () => {};
/**
 * Passkey support for use while rendering. The pre-built page assumes "yes" and the browser then
 * gives the real answer, so the first render matches the HTML (no hydration error).
 */
export function usePasskeysSupported() {
  return useSyncExternalStore(noSubscribe, passkeysSupported, () => true);
}

export async function signInWithPasskey() {
  const { error } = await auth().signIn.passkey();
  if (!error) return;
  if (CANCELLED.has(errCode(error))) {
    throw new ApiError("Passkey sign-in was cancelled or no passkey was found on this device.", 400);
  }
  throw new ApiError(error.message || "Passkey sign-in didn't work. Try again.", error.status ?? 400);
}

export async function addPasskey(name: string) {
  const res = await auth().passkey.addPasskey({ name });
  const error = res?.error;
  if (!error) return;
  if (errCode(error) === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
    throw new ApiError("This device already has a passkey for the admin.", 400);
  }
  if (CANCELLED.has(errCode(error))) {
    throw new ApiError("Passkey setup was cancelled.", 400);
  }
  throw new ApiError(error.message || "Couldn't add the passkey. Try again.", error.status ?? 400, error as Record<string, unknown>);
}

export async function listPasskeys() {
  return call<PasskeyInfo[]>("/auth/passkey/list-user-passkeys");
}

export async function deletePasskey(id: string) {
  await call("/auth/passkey/delete-passkey", { method: "POST", body: JSON.stringify({ id }) });
}

/** A friendly name for a new passkey, e.g. "iPhone" or "Windows PC". */
export function deviceName() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android phone";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return "This device";
}

/* ---------- Email code backup ---------- */

export async function sendLoginCode(email: string, captchaToken: string) {
  await call("/auth/email-otp/send-verification-otp", {
    method: "POST",
    headers: captchaToken ? { "x-captcha-response": captchaToken } : {},
    body: JSON.stringify({ email: email.trim().toLowerCase(), type: "sign-in" }),
  });
}

export async function backupSignIn(email: string, otp: string, recoveryCode: string) {
  return call<{ ok: true; firstSetup: boolean }>("/login/backup", {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase(), otp, recoveryCode: recoveryCode.trim() }),
  });
}

/* ---------- Recovery codes and sessions ---------- */

export async function createRecoveryCodes() {
  const { codes } = await call<{ codes: string[] }>("/admin/account/recovery-codes", { method: "POST" });
  return codes;
}

export async function signOut() {
  await call("/auth/sign-out", { method: "POST", body: "{}" }).catch(() => {});
}

export async function signOutEverywhere() {
  await call("/auth/revoke-sessions", { method: "POST", body: "{}" });
}
