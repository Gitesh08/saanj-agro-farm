// Checks what the scheduled sync scraped before it is committed, because a commit to main ends up
// on the live site. Usage: node scripts/check-synced-data.mjs <folder holding src/data and public/reels>
// Anything unexpected stops the sync, and the site keeps its current data.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2];
const DATA = new Set(["src/data/reviews.json", "src/data/reviews-summary.json", "src/data/reels.json"]);
const IMAGE = /^public\/reels\/[\w-]{1,40}\.jpg$/;
const HOSTS = /^https:\/\/(www\.instagram\.com|www\.google\.com|maps\.google\.com|[\w-]+\.googleusercontent\.com)\//;
const LOCAL = /^\/[\w][\w./-]*$/;
const problems = [];

function checkLinks(value, file) {
  if (!value || typeof value !== "object") return;
  for (const [key, v] of Object.entries(value)) {
    if (typeof v === "string" && /url|link|photo|image/i.test(key) && v && !HOSTS.test(v) && !LOCAL.test(v)) {
      problems.push(`${file}: unexpected link in "${key}": ${v.slice(0, 80)}`);
    }
    checkLinks(v, file);
  }
}

let seen = 0;
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  const path = join(entry.parentPath, entry.name);
  const rel = relative(root, path).replaceAll("\\", "/");
  seen++;
  if (!entry.isFile()) problems.push(`${rel}: not a normal file`);
  else if (DATA.has(rel)) {
    if (statSync(path).size > 1024 * 1024) problems.push(`${rel}: too big`);
    else {
      try {
        checkLinks(JSON.parse(readFileSync(path, "utf8")), rel);
      } catch {
        problems.push(`${rel}: not valid JSON`);
      }
    }
  } else if (IMAGE.test(rel)) {
    const bytes = readFileSync(path);
    if (bytes.length > 3 * 1024 * 1024 || bytes[0] !== 0xff || bytes[1] !== 0xd8) problems.push(`${rel}: not a normal JPEG`);
  } else problems.push(`${rel}: unexpected file`);
}
if (!seen) problems.push("nothing to check");

if (problems.length) {
  console.error(`Sync stopped:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Synced data looks right (${seen} files).`);
