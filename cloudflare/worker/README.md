# Saanj Worker

One Cloudflare Worker (`saanj-agro-farm`) serves the whole site:

- the static Next.js export in `out/`
- photos and videos from the private R2 bucket `saanj-media`, at `/files/...`
- the owner sign-in and admin API at `/api/...`, with data in the D1 database `saanj-db`

## Bookings and prices

Bookings and package prices are stored in D1. Every add, edit and delete goes straight to the
database. Each change also raises one shared version number. While an admin page is open and on
screen, it checks that number every 4 seconds, and again when the tab comes back into view or the
phone comes back online. When the number changes, the page reloads its data, so other devices catch
up within about 4 seconds. Other tabs in the same browser are told at once.

Guests can't change anything. The website only reads the saved prices (`GET /api/packages`).
Until prices are saved once from Rates & Photos, the website shows the built-in defaults.

## How owner sign-in works

There are no passwords.

- **Everyday sign-in: a passkey.** You confirm with your fingerprint, face or screen lock. Passkeys
  work in Safari on iPhone, Chrome on Android, Windows Hello and Mac Touch ID, and can't be phished.
- **Backup sign-in: an email code plus a recovery code.** A 6-digit code is emailed to the owner and
  works for 10 minutes. With it you also need one of the 10 recovery codes saved during setup; each
  one works once. Someone who gets into the Gmail account still can't sign in.
- **Keeping the admin hidden.** The public website no longer links to the admin. A visitor who
  isn't signed in gets a Turnstile bot check instead of the login page. Passing it gives a signed
  cookie for 2 hours, tied to that browser. All sign-in calls need that cookie too.
- **Admin email only.** Any other email is refused at the first step and never reaches the code
  screen. The admin email gets at most 8 codes an hour, from all networks together.
- **Strikes per network (IP).** A wrong email, a failed bot check, a wrong code or a failed passkey
  each count as one strike. After 5 strikes the network waits 5 minutes, then 10, 20 and so on, up
  to 6 hours, before it can even load the login page. Strikes are forgotten after a quiet day and
  cleared by a successful sign-in.
- **Rate limits (Cloudflare, in memory, no database work).** 30 requests a minute per IP for admin
  pages and sign-in calls. 240 a minute for the signed-in admin's data calls.
- The Worker checks the session before it sends any `/admin` page. Without one you're sent to
  `/admin/login`, and before setup is finished you're sent to `/admin/setup`. Every `/api/admin` call
  checks the session again. Admin pages are never cached, can't be shown inside another site, and
  aren't indexed by search engines.
- Only emails listed in `ADMIN_EMAILS` can get an account. Removing an email locks it out at once,
  even if it is already signed in. Everyone else sees the same messages but
  never receives a code.
- Sessions last 7 days and use HttpOnly, Secure, SameSite=Strict cookies.
- Adding another passkey, or making new recovery codes, needs a sign-in from the last 15 minutes.
  The last passkey can't be removed.
- Each email address gets 3 tries. After that the wait grows: 1, 2, 4, 8 minutes and so on, up to
  an hour. Each IP can ask for 5 codes every 10 minutes.
- An alert email goes out when a passkey is added, when the backup sign-in is used, when new recovery
  codes are made, and after 5 or 10 failed tries.
- Sign-ins, uploads, deletes and gallery saves are written to `audit_log`. Database triggers stop
  rows from being changed or deleted.

## Settings in the Cloudflare dashboard

Go to Workers & Pages → saanj-agro-farm → Settings → Variables and Secrets. Type these in there and
don't paste them anywhere else. `keep_vars` in `wrangler.jsonc` keeps them across deploys.

| Name | Type | Value |
| --- | --- | --- |
| `ADMIN_EMAILS` | Text | The owner's email. Separate several with commas. |
| `BETTER_AUTH_SECRET` | Secret | A random string; see below. |
| `RESEND_API_KEY` | Secret | From resend.com → API Keys (Sending access). |
| `TURNSTILE_SECRET_KEY` | Secret | From Cloudflare → Turnstile → your widget. |
| `EMAIL_FROM` | Text, optional | For example `Saanj Admin <admin@your-domain>`, after you verify a domain in Resend. |

Delete the old `ADMIN_KEY` secret if it is still there. It is no longer used.

Make `BETTER_AUTH_SECRET` on your own computer:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Notes:

- **Resend without a domain.** Until you verify a domain, Resend sends only from
  `onboarding@resend.dev`, and only to the email you signed up to Resend with. Sign up to Resend with
  the owner's Gmail. Once the custom domain is added, verify it in Resend and set `EMAIL_FROM`.
- **Turnstile.** Create a widget for your `saanj-agro-farm.<subdomain>.workers.dev` hostname (add the custom domain
  later). The site key is public: put it in `.env.production` as `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
  The secret key goes in the Worker. Set both or neither. With only the secret set, every code
  request is refused.

## First deploy

```bash
npx wrangler d1 migrations apply saanj-db --remote   # creates the tables (once, and after schema changes)
npm run deploy                                       # next build + wrangler deploy
```

## First sign-in

1. Open `/admin/login` → **Use an email code instead** → enter the owner's email.
2. Type the code from the email and leave the recovery code empty. This works only the first time.
3. **Add passkey on this device.** Use the phone you use most.
4. **Create recovery codes.** Copy or download them, then keep them away from the phone: a password
   manager or a printed sheet at home.
5. Later, open Settings (gear icon) on your laptop and choose **Add this device**. Do it within
   15 minutes of signing in.
6. Open Rates & Photos once and save the gallery, so the guest pages get their list.

## Local development (Codespaces)

`wrangler dev` can't run on the Windows PC, because Smart App Control blocks `workerd.exe`. Use a
Codespace:

```bash
npm ci
npx wrangler d1 migrations apply saanj-db --local
npm run preview          # next build + wrangler dev on port 8787
```

Make a `.dev.vars` file in the project root. It is ignored by git:

```
ADMIN_EMAILS=owner@example.com
BETTER_AUTH_SECRET=any-long-random-string
BETTER_AUTH_URL=https://<codespace-name>-8787.app.github.dev
ALLOWED_ORIGIN=https://<codespace-name>-8787.app.github.dev
```

Without `RESEND_API_KEY`, sign-in codes are printed in the terminal and no email is sent. Leave
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` empty and skip `TURNSTILE_SECRET_KEY` locally. Set the 8787 port to
Public, or open it in the same browser that is signed in to GitHub. Passkeys made in a Codespace
belong to that Codespace's address and won't work on the real site.

`npm run dev` (plain Next, no Worker) still runs the demo admin, which signs in with
`sanjay@saanj.in / saanj2026` and keeps media in the browser.

## Files

| File | What it does |
| --- | --- |
| `src/index.ts` | Router, same-origin check, list of allowed Better Auth endpoints |
| `src/auth.ts` | Better Auth setup: passkeys, email code, Turnstile, rate limits, allowlist hooks |
| `src/backup.ts` | Email code + recovery code sign-in, growing waits, recovery codes |
| `src/gate.ts` | Bot check page and cookie, strikes per IP, rate limit helper, hourly code cap |
| `src/guard.ts` | Admin session check, recent-sign-in check, setup state |
| `src/data.ts` | Bookings and prices: field checks, booking numbers (SJ-1001 onwards), version number |
| `src/media.ts` | Uploads (type and size checks), deletes, gallery list, file serving with ranges |
| `src/schema.ts` | Drizzle tables. Run `npx drizzle-kit generate --config cloudflare/worker/drizzle.config.ts` after changing it, then apply the migration |
| `migrations/` | D1 migrations. The end of `0000` makes the audit log append-only; `0001` adds bookings and settings |
