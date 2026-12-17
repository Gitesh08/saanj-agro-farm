import type { Env } from "./env";
import { clientIp } from "./env";

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sends one email through Resend. Without RESEND_API_KEY it only logs (local dev). */
export async function sendEmail(env: Env, to: string, subject: string, lines: string[]) {
  const text = lines.join("\n\n");
  if (!env.RESEND_API_KEY) {
    console.log(`[email to ${to}] ${subject}\n${text}`);
    return;
  }
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#2b1d14">${lines
    .map((l) => `<p>${escape(l)}</p>`)
    .join("")}</div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM || "Saanj Admin <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
      html,
    }),
  });
  if (!res.ok) console.error("email send failed", res.status, await res.text());
}

export function sendLoginCode(env: Env, to: string, code: string) {
  return sendEmail(env, to, `${code} is your Saanj admin sign-in code`, [
    `Your sign-in code is ${code}.`,
    "It expires in 10 minutes. If you didn't try to sign in, ignore this email and nobody can get in without it.",
  ]);
}

/** Security alerts go to every admin email. */
export async function sendAlert(env: Env, request: Request, emails: string[], subject: string, what: string) {
  const where = [clientIp(request), (request as { cf?: { city?: string; country?: string } }).cf?.city, (request as { cf?: { country?: string } }).cf?.country]
    .filter(Boolean)
    .join(", ");
  await Promise.allSettled(
    emails.map((to) =>
      sendEmail(env, to, `Saanj admin: ${subject}`, [
        what,
        `When: ${new Date().toUTCString()}`,
        where ? `From: ${where}` : "",
        "If this wasn't you, sign in with your passkey, remove unknown passkeys in Settings and create new recovery codes.",
      ].filter(Boolean))
    )
  );
}
