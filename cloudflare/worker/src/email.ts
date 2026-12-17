import type { Env } from "./env";
import { clientIp } from "./env";

/*
 * Emails for the admin: sign-in codes and security alerts.
 *
 * Built for email clients, not browsers: a table layout with inline styles and no images or web
 * fonts (Gmail, Apple Mail and Outlook all render it the same way). Every email also has a plain-text
 * version. There are deliberately no links: a sign-in email without links can't be confused with a
 * phishing email, and nobody is trained to click one.
 */

const C = {
  page: "#F7F2EA", // warm khadi ivory
  card: "#FFFDF9",
  line: "#EDE4D5", // sandstone courtyard
  ink: "#231B15", // roasted tamarind
  muted: "#64564A", // earthy teak
  accent: "#C85A32", // sunset terracotta
  night: "#1B1714",
};
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* ---------- where a request came from ---------- */

interface Origin {
  when: string;
  place: string;
  device: string;
  ip: string;
}

function deviceFrom(ua: string) {
  const os = /iPhone/.test(ua) ? "iPhone"
    : /iPad/.test(ua) ? "iPad"
    : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows"
    : /Macintosh|Mac OS X/.test(ua) ? "Mac"
    : /Linux/.test(ua) ? "Linux"
    : "";
  const browser = /Edg\//.test(ua) ? "Edge"
    : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /OPR\//.test(ua) ? "Opera"
    : /Firefox\//.test(ua) ? "Firefox"
    : /CriOS|Chrome\//.test(ua) ? "Chrome"
    : /Safari\//.test(ua) ? "Safari"
    : "";
  return [browser, os].filter(Boolean).join(" on ") || "Unknown device";
}

function originOf(request: Request): Origin {
  const cf = (request as { cf?: { city?: string; region?: string; country?: string } }).cf ?? {};
  let country = cf.country ?? "";
  try {
    if (country) country = new Intl.DisplayNames(["en"], { type: "region" }).of(country) ?? country;
  } catch {
    /* keep the code */
  }
  const when = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());
  return {
    when: `${when} IST`,
    place: [cf.city, cf.region !== cf.city ? cf.region : "", country].filter(Boolean).join(", ") || "Unknown location",
    device: deviceFrom(request.headers.get("User-Agent") ?? ""),
    ip: clientIp(request) || "Unknown",
  };
}

/* ---------- layout ---------- */

function detailsTable(o: Origin) {
  const row = (label: string, value: string) => `<tr>
<td style="padding:6px 0;font:13px/1.4 ${SANS};color:${C.muted};width:84px;vertical-align:top">${label}</td>
<td style="padding:6px 0;font:13px/1.4 ${SANS};color:${C.ink};vertical-align:top">${esc(value)}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};margin-top:8px">
${row("When", o.when)}${row("Where", o.place)}${row("Device", o.device)}${row("IP", o.ip)}</table>`;
}

function layout(opts: { preheader: string; label: string; labelColor?: string; title: string; body: string }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page}">${esc(opts.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.page}" style="background:${C.page}">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 16px">
<span style="font:400 26px/1 ${SERIF};color:${C.ink};letter-spacing:-0.3px">Saanj</span>
<span style="font:13px/1 ${SANS};color:${C.muted};padding-left:8px">Agro Tourism Resort &middot; Admin</span>
</td></tr>
<tr><td bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:12px;padding:28px 28px 24px">
<p style="margin:0 0 6px;font:600 12px/1.4 ${SANS};color:${opts.labelColor ?? C.accent}">${esc(opts.label)}</p>
<h1 style="margin:0 0 16px;font:400 26px/1.25 ${SERIF};color:${C.ink}">${esc(opts.title)}</h1>
${opts.body}
</td></tr>
<tr><td style="padding:16px 4px 0;font:12px/1.5 ${SANS};color:${C.muted}">
You're getting this because this address is the admin for the Saanj website. This is an automatic
message; replies aren't read.
</td></tr>
</table></td></tr></table></body></html>`;
}

const para = (html: string, extra = "") =>
  `<p style="margin:0 0 14px;font:15px/1.55 ${SANS};color:${C.ink};${extra}">${html}</p>`;

/* ---------- sending ---------- */

interface Mail {
  subject: string;
  html: string;
  text: string;
}

/** Sends one email through Resend. Without RESEND_API_KEY it only logs (local dev). */
export async function sendEmail(env: Env, to: string, mail: Mail) {
  if (!env.RESEND_API_KEY) {
    console.log(`[email to ${to}] ${mail.subject}\n${mail.text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM || "Saanj Admin <onboarding@resend.dev>",
      to: [to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      // A unique id stops Gmail from folding separate alerts into one thread.
      headers: { "X-Entity-Ref-ID": crypto.randomUUID() },
    }),
  });
  if (!res.ok) console.error("email send failed", res.status, await res.text());
}

/* ---------- the emails ---------- */

export function loginCodeEmail(code: string, o: Origin): Mail {
  const body = `${para("Enter this code on the sign-in page. It works once, for the next 10 minutes.")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px">
<tr><td align="center" bgcolor="${C.page}" style="background:${C.page};border:1px solid ${C.line};border-radius:10px;padding:18px 12px">
<span style="font:600 34px/1 ${MONO};letter-spacing:10px;color:${C.night};padding-left:10px">${esc(code)}</span>
</td></tr></table>
${para(`<strong>Didn't ask for this?</strong> Ignore this email. Don't share the code with anyone, even someone who says they're from Saanj.`, `color:${C.muted};font-size:14px`)}
<p style="margin:0 0 2px;font:600 12px/1.4 ${SANS};color:${C.muted}">Requested from</p>
${detailsTable(o)}`;
  return {
    subject: `${code} is your Saanj admin sign-in code`,
    html: layout({ preheader: `Your code is ${code}. It expires in 10 minutes.`, label: "Admin sign-in", title: "Your sign-in code", body }),
    text: [
      "Saanj Admin",
      "",
      `Your sign-in code: ${code}`,
      "Enter it on the sign-in page. It works once, for the next 10 minutes.",
      "",
      "Didn't ask for this? Ignore this email. Don't share the code with anyone.",
      "",
      `Requested from: ${o.place} · ${o.device} · ${o.when} · IP ${o.ip}`,
    ].join("\n"),
  };
}

export function alertEmail(title: string, what: string, o: Origin): Mail {
  const body = `${para(esc(what))}
${detailsTable(o)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px">
<tr><td bgcolor="${C.page}" style="background:${C.page};border-left:3px solid ${C.accent};border-radius:6px;padding:14px 16px">
<p style="margin:0 0 6px;font:600 14px/1.4 ${SANS};color:${C.ink}">If this wasn't you</p>
<p style="margin:0;font:14px/1.55 ${SANS};color:${C.ink}">Sign in with your passkey, open <strong>Settings</strong> and choose
<strong>Sign out everywhere</strong>. Then remove any passkey you don't recognise and create new recovery codes.</p>
</td></tr></table>`;
  return {
    subject: `Security alert: ${title}`,
    html: layout({ preheader: what, label: "Security alert", title: title.charAt(0).toUpperCase() + title.slice(1), body }),
    text: [
      "Saanj Admin · Security alert",
      "",
      what,
      "",
      `When: ${o.when}`,
      `Where: ${o.place}`,
      `Device: ${o.device}`,
      `IP: ${o.ip}`,
      "",
      "If this wasn't you: sign in with your passkey, open Settings and choose Sign out everywhere. Then remove any passkey you don't recognise and create new recovery codes.",
    ].join("\n"),
  };
}

export function sendLoginCode(env: Env, request: Request, to: string, code: string) {
  return sendEmail(env, to, loginCodeEmail(code, originOf(request)));
}

/** Security alerts go to every admin email. */
export async function sendAlert(env: Env, request: Request, emails: string[], title: string, what: string) {
  const mail = alertEmail(title, what, originOf(request));
  await Promise.allSettled(emails.map((to) => sendEmail(env, to, mail)));
}
