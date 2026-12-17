# Saanj on Cloudflare Workers

One Worker (`wrangler.jsonc` at the repo root) serves the whole site from `out/` and
runs the media code in `src/index.js` for two paths only:

| Address | What it does |
|---|---|
| `/api/gallery` | Public list of gallery items |
| `/api/admin/*` | Upload, delete, save (owner only, behind Cloudflare Access) |
| `/files/...` | Photos and videos from R2, cached for a year, with byte ranges for video |

It works on the free `*.workers.dev` address. Stored links look like
`/files/gallery/2026-12/<id>.webp` (no hostname), so they keep working after a custom
domain is added.

## Setup

1. **Bucket first:** R2 → Create bucket → `saanj-media` (public access off).
2. **Worker from GitHub:** Workers & Pages → Create → Import a repository → pick the repo.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy` (the default)
   The site is live at `https://saanj-agro.<your-subdomain>.workers.dev`.
3. **Login protection:** Zero Trust → Access → Applications → Add → Self-hosted.
   - Domain: the workers.dev address above, path `admin`; add it again with path `api/admin`.
   - Policy: Allow → Emails → the owner's email and yours.
   - Copy the **AUD tag** and the **team domain**.
4. **Two settings:** Worker → Settings → Variables and Secrets → add
   `ACCESS_TEAM_DOMAIN` (e.g. `saanj.cloudflareaccess.com`) and `ACCESS_AUD`.
   `keep_vars` in `wrangler.jsonc` stops later deploys from removing them.
5. **First run:** open `/admin`, sign in with the emailed code, change any photo's
   category once. That saves the six homepage photos into the shared list.

Every push to the main branch builds and deploys automatically.

## Adding a custom domain later

1. Worker → Settings → Domains & Routes → Add → Custom domain.
2. Add the new domain to the Access application (both paths).
3. Optional, automatic resizing: Images → Transformations → enable for the zone, and add
   `NEXT_PUBLIC_IMAGE_RESIZING=on` to `.env.production`. Push to redeploy.

No code or file changes; existing links keep working.

## Security

- `/admin` and `/api/admin/*` sit behind Cloudflare Access (email code sign-in).
- The code also verifies the Access token's signature, audience, issuer and expiry.
- Writes are only accepted from the site's own address.
- Uploads are limited by type and size, checked by their first bytes, and saved under
  random names. The gallery list is capped at 30 items and cleaned of unknown fields.

## Free tier (check Cloudflare's pricing pages, they change)

| Service | Free allowance | This site |
|---|---|---|
| Static pages, scripts, styles | free, unlimited | not counted as requests |
| Worker requests (`/api`, `/files`) | 100,000 a day | one per photo/video view: about 3,000 gallery visits a day |
| R2 storage | 10 GB | 30 items, under 1 GB |
| R2 reads / writes | 10M / 1M a month | far below |
| Access | 50 users | 1–2 |

## Commands

```bash
npm run deploy    # build and deploy from this computer
npm run preview   # build and run locally (needs Windows Smart App Control to allow workerd)
```
