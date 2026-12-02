import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_COOKIE_NAME = "saanj_admin_session";
export const DEMO_ADMIN_EMAIL = "devendra@saanj.in";
export const DEMO_ADMIN_PASS = "saanj2026";

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_COOKIE_NAME)?.value === "authenticated";
}

export async function requireAdminAuth(): Promise<void> {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }
}
