// Self-hosted fonts: the files live in public/fonts, so visitors never connect to Google.
//
//   node scripts/fonts.mjs          Download the fonts again (after adding an icon, or to update).
//   node scripts/fonts.mjs --check  Part of every build: stops if the code uses an icon that the
//                                   trimmed icon font does not have. Needs no network.
//
// Text fonts keep only the Latin alphabets (English, plus accented letters and the ₹ sign).
// The icon font keeps one style and only the icons the code mentions, instead of the 4 MB
// file with every weight of every icon.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const OUT_DIR = join(ROOT, "public", "fonts");
const CSS_FILE = join(ROOT, "src", "app", "fonts.css");
const PRELOAD_FILE = join(ROOT, "src", "app", "fontPreloads.ts");
const LOCK_FILE = join(ROOT, "scripts", "fonts.lock.json");

const TEXT_FONTS =
  "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700" +
  "&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700" +
  "&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap";
// Size 24, weight 400, no grade: the only style the site uses. Fill stays adjustable (stars).
const ICON_FONT = "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0";
const ICON_NAMES =
  "https://raw.githubusercontent.com/google/material-design-icons/master/variablefont/MaterialSymbolsOutlined%5BFILL%2CGRAD%2Copsz%2Cwght%5D.codepoints";
const KEEP_SUBSETS = new Set(["latin", "latin-ext"]);
/** Shown on the first screen, so the browser fetches them straight away. */
const PRELOAD = [
  ["Newsreader", "normal", "latin"],
  ["DM Sans", "normal", "latin"],
  ["Material Symbols Outlined", "normal", "icons"],
];
// Google sends woff2 only to browsers it knows.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

/** Every word in the app's code (not the files this script writes). Icons are written as words, so this finds them all (and more). */
function wordsInCode() {
  const words = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name) && path !== PRELOAD_FILE) for (const w of readFileSync(path, "utf8").match(/[a-z][a-z0-9_]*/g) ?? []) words.add(w);
    }
  };
  walk(join(ROOT, "src"));
  return words;
}

if (process.argv.includes("--check")) {
  const lock = JSON.parse(readFileSync(LOCK_FILE, "utf8"));
  const have = new Set(lock.icons);
  const missing = [...wordsInCode()].filter((w) => lock.allIcons.includes(w) && !have.has(w));
  if (missing.length) {
    console.error(`fonts: the icon font is missing ${missing.join(", ")}. Run: node scripts/fonts.mjs`);
    process.exit(1);
  }
  console.log(`fonts: all ${have.size} icons the code can use are in the icon font.`);
  process.exit(0);
}

const get = async (url, type) => {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return type === "text" ? res.text() : Buffer.from(await res.arrayBuffer());
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const allIcons = (await get(ICON_NAMES, "text")).split("\n").map((l) => l.split(" ")[0]).filter(Boolean);
const words = wordsInCode();
const icons = allIcons.filter((n) => words.has(n)).sort();

const blocks = [];
for (const m of (await get(TEXT_FONTS, "text")).matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)) {
  if (KEEP_SUBSETS.has(m[1])) blocks.push({ subset: m[1], css: m[2] });
}
const iconCss = await get(`${ICON_FONT}&icon_names=${icons.join(",")}`, "text");
blocks.push({ subset: "icons", css: iconCss.match(/@font-face \{[^}]+\}/)[0] });
// Google's own helper class for the icons, as its stylesheet had it.
const iconClass = iconCss.match(/\.material-symbols-outlined \{[^}]+\}/)[0];

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });
const files = new Map();
const preloads = [];
let total = 0;
for (const block of blocks) {
  const family = block.css.match(/font-family: '([^']+)'/)[1];
  const style = block.css.match(/font-style: (\w+)/)[1];
  const url = block.css.match(/url\((https:[^)]+)\)/)[1];
  if (!files.has(url)) {
    const data = await get(url);
    const name = `${slug(family)}-${style}-${block.subset}.${createHash("sha256").update(data).digest("hex").slice(0, 10)}.woff2`;
    writeFileSync(join(OUT_DIR, name), data);
    files.set(url, `/fonts/${name}`);
    total += data.length;
  }
  block.css = block.css.replace(url, files.get(url));
  if (PRELOAD.some(([f, s, sub]) => f === family && s === style && sub === block.subset)) preloads.push(files.get(url));
}

writeFileSync(
  CSS_FILE,
  `/* Made by scripts/fonts.mjs. Do not edit: run node scripts/fonts.mjs instead. */\n\n${blocks
    .map((b) => `/* ${b.subset} */\n${b.css}`)
    .join("\n\n")}\n\n${iconClass}\n`
);
writeFileSync(
  PRELOAD_FILE,
  `// Made by scripts/fonts.mjs. The font files the first screen needs.\nexport const FONT_PRELOADS = ${JSON.stringify([...new Set(preloads)], null, 2)};\n`
);
writeFileSync(LOCK_FILE, JSON.stringify({ icons, allIcons }) + "\n");
writeFileSync(
  join(OUT_DIR, "LICENSES.txt"),
  `DM Sans, IBM Plex Mono, Inter and Newsreader: SIL Open Font License 1.1, https://openfontlicense.org
Material Symbols: Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0
All downloaded from Google Fonts (https://fonts.google.com) by scripts/fonts.mjs.
`
);
console.log(`fonts: ${files.size} files, ${Math.round(total / 1024)} KB in all, ${icons.length} icons.`);
