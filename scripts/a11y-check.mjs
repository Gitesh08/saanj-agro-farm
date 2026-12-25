/**
 * Automated accessibility check (WCAG 2.2 A and AA) of the built public pages, run before deploy.
 *
 *   npm run build && npm run a11y
 *
 * Opens out/ in the Chrome installed on this computer (or CHROME_PATH), on desktop and phone,
 * including the menu, photo and reel pop-ups and each sun-dial time. Exits with 1 if anything fails.
 * It finds only part of all possible problems: also try new features with just the keyboard.
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import puppeteer from "puppeteer-core";

const OUT = join(import.meta.dirname, "..", "out");
const AXE = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2",
};

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const file = join(OUT, path);
  for (const candidate of [file, `${file}.html`, join(file, "index.html")]) {
    const body = file.startsWith(OUT) && (await readFile(candidate).catch(() => null));
    if (body) return res.writeHead(200, { "content-type": TYPES[extname(candidate)] ?? "application/octet-stream" }).end(body);
  }
  res.writeHead(404, { "content-type": "text/html" }).end(await readFile(join(OUT, "404.html")).catch(() => "Run npm run build first"));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${server.address().port}`;

const DESKTOP = { width: 1366, height: 850 };
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const click = (selector) => async (page) => {
  await page.$eval(selector, (element) => element.click());
  await wait(700);
};

const CHECKS = [
  ["Home", "/", DESKTOP],
  ["Home, phone", "/", PHONE],
  ["Home, phone menu", "/", PHONE, click('button[aria-label="Menu"]')],
  ["Home, reel open", "/", DESKTOP, click(".reel-card-item")],
  ...[1, 2, 4].map((n) => [`Home, sun-dial time ${n}`, "/", DESKTOP, click(`#sundial [role=group] button:nth-child(${n})`)]),
  ["Gallery", "/gallery", DESKTOP],
  ["Gallery, photo open", "/gallery", PHONE, click(".gallery-pin")],
  ["Page not found", "/no-such-page", PHONE],
];

const browser = await puppeteer.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }
);

async function check([name, path, viewport, prepare]) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setBypassCSP(true);
  await page.setViewport(viewport);
  // Reduced motion: colours are measured on the finished page, not halfway through a fade.
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(base + path, { waitUntil: "load" });
  await wait(2800); // the cookie bar appears after 2.4 s
  if (prepare) await prepare(page);
  await page.evaluate(AXE);
  const violations = await page.evaluate(async () => {
    const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
    const result = await window.axe.run({ exclude: [["iframe"]] }, { runOnly: tags, iframes: false });
    return result.violations.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.map((n) => n.target.join(" ") + "\n        " + n.html.slice(0, 160)) }));
  });
  // Something wider than the screen stretches the whole page on phones and pushes buttons out of view.
  const width = await page.evaluate(() => Math.max(window.innerWidth, document.documentElement.scrollWidth));
  if (width > viewport.width) violations.push({ id: "page-too-wide", help: `The page is ${width}px wide on a ${viewport.width}px screen`, nodes: [] });
  await context.close();
  return { name, violations };
}

let failed = 0;
try {
  // Three pages at a time: quick, without overloading the computer.
  const queue = [...CHECKS];
  const results = [];
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) results.push(await check(queue.shift())); }));
  for (const { name, violations } of results) {
    console.log(`${violations.length ? "FAIL" : "ok  "}  ${name}`);
    for (const v of violations) {
      failed++;
      console.log(`      ${v.id}: ${v.help}\n      - ${v.nodes.slice(0, 5).join("\n      - ")}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} accessibility problem(s) found.` : "\nNo automated accessibility problems found.");
process.exitCode = failed ? 1 : 0;
