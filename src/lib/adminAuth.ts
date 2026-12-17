// Demo-only owner auth, kept in localStorage. Replace with a real backend before going live.

export const ADMIN_EMAIL = "sanjay@saanj.in";
const DEFAULT_PASSWORD = "saanj2026";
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
