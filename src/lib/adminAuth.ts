// Demo-only owner auth for `next dev`, kept in localStorage. The live site signs in through the
// Worker (adminApi.ts); production builds leave the demo password out.

export const ADMIN_EMAIL = "sanjay@saanj.in";
export const DEFAULT_PASSWORD = process.env.NODE_ENV === "production" ? "" : "saanj2026";
const SESSION_KEY = "saanj_demo_admin";
const PASSWORD_KEY = "saanj_demo_admin_password";

export function getAdminPassword(): string {
  if (typeof window === "undefined") return DEFAULT_PASSWORD;
  return window.localStorage.getItem(PASSWORD_KEY) || DEFAULT_PASSWORD;
}

export function setAdminPassword(password: string) {
  window.localStorage.setItem(PASSWORD_KEY, password);
}

export function startAdminSession() {
  window.localStorage.setItem(SESSION_KEY, "1");
}

export function endAdminSession() {
  window.localStorage.removeItem(SESSION_KEY);
}
