// Runs after `next build`. Writes out/_headers, which Cloudflare applies to the public pages it
// serves straight from storage (the Worker adds headers to everything else itself).
//
// The Content-Security-Policy allows the exact inline scripts the build produced, by hash, and
// nothing else inline. It also checks that link previews point at the real https:// address.
// Any problem stops the build, so a broken policy can never reach the live site.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { BASE_HEADERS, inlineScriptHashes, pagePolicy } from "../cloudflare/worker/src/security.ts";

const OUT = "out";
const fail = (msg) => {
  console.error(`\nsecurity-headers: ${msg}\n`);
  process.exit(1);
};

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

// Admin pages go through the Worker, which builds their policy per page.
const isAdmin = (file) => {
  const rel = relative(OUT, file).split(sep).join("/");
  return rel === "admin.html" || rel.startsWith("admin/");
};
const pages = walk(OUT).filter((f) => f.endsWith(".html") && !isAdmin(f));
if (!pages.length) fail("no pages found in out/. Run next build first.");

// 1. Link previews must use the live https:// address, never localhost.
const home = readFileSync(join(OUT, "index.html"), "utf8");
const ogImage = /<meta property="og:image" content="([^"]+)"/.exec(home)?.[1] ?? "";
if (!/^https:\/\//.test(ogImage) || /localhost|127\.0\.0\.1/.test(ogImage)) {
  fail(
    `link previews point at "${ogImage || "nothing"}". Set NEXT_PUBLIC_SITE_URL=https://<your live address> ` +
      "in .env.production.local (or, for Cloudflare's Git builds, under the Worker's Settings > Build > Variables and secrets), then build again."
  );
}

// 2. One policy for every public page: the hashes of all their inline scripts.
const hashes = new Set();
for (const file of pages) for (const h of await inlineScriptHashes(readFileSync(file, "utf8"))) hashes.add(h);
const csp = pagePolicy("public", [...hashes].sort());

const lines = [
  "/*",
  `  Content-Security-Policy: ${csp}`,
  ...Object.entries(BASE_HEADERS).map(([k, v]) => `  ${k}: ${v}`),
  "",
  // Built files have the content hash in their name, so they can be cached forever.
  "/_next/static/*",
  "  ! Cache-Control",
  "  Cache-Control: public, max-age=31536000, immutable",
  // Font file names carry a hash of their contents, so a changed font gets a new name.
  "/fonts/*",
  "  ! Cache-Control",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
];
// Cloudflare refuses lines over 2,000 characters.
const longest = Math.max(...lines.map((l) => l.length));
if (longest > 2000) fail(`a header line is ${longest} characters; Cloudflare allows 2,000.`);

writeFileSync(join(OUT, "_headers"), lines.join("\n"));
console.log(
  `security-headers: ${pages.length} public pages, ${hashes.size} inline scripts allowed by hash, ` +
    `previews at ${new URL(ogImage).origin}. Wrote out/_headers (longest line ${longest} chars).`
);
