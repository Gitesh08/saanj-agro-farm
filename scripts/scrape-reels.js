/**
 * Saanj Agro Tourism Resort - Instagram Reels Metadata & Cover Syncer
 *
 * Visits each public `/embed/captioned/` Reel page with Puppeteer, extracts
 * the real cover thumbnail, creator avatar, handle, and caption, downloads the
 * images locally into `public/reels/` (avoiding Instagram CDN expiry/CORS),
 * and writes `src/data/reels.json`.
 *
 * Resilience & Fallback Rule:
 * - Never blanks out `src/data/reels.json` if Puppeteer is absent or fails.
 */

const fs = require('node:fs');
const path = require('node:path');

const REELS_JSON_PATH = path.resolve(__dirname, '../src/data/reels.json');
const REELS_PUBLIC_DIR = path.resolve(__dirname, '../public/reels');

const REEL_IDS = [
  'DdoEtUPhb5G',
  'DAclFUNCbZU',
  'DCUn6N6tOE6',
  'C1w6nNSKjPR',
];

function getChromeExecutablePath() {
  if (
    process.env.PUPPETEER_EXECUTABLE_PATH &&
    fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)
  ) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  if (process.platform === 'win32') {
    const winPaths = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      process.env.LOCALAPPDATA
        ? path.join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe')
        : null,
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    ];
    for (const p of winPaths) {
      if (p && fs.existsSync(p)) return p;
    }
  }

  if (process.platform === 'linux') {
    const linuxPaths = [
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium-browser',
      '/usr/bin/chromium',
    ];
    for (const p of linuxPaths) {
      if (fs.existsSync(p)) return p;
    }
  }

  if (process.platform === 'darwin') {
    const macPaths = [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ];
    for (const p of macPaths) {
      if (fs.existsSync(p)) return p;
    }
  }

  return undefined;
}

function getExistingReels() {
  try {
    if (fs.existsSync(REELS_JSON_PATH)) {
      return JSON.parse(fs.readFileSync(REELS_JSON_PATH, 'utf-8'));
    }
  } catch (err) {
    console.warn('Could not read existing reels.json:', err.message);
  }
  return [];
}

async function downloadImage(url, destPath) {
  if (!url || !url.startsWith('http')) return false;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Referer: 'https://www.instagram.com/',
      },
    });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 500) return false;
    fs.writeFileSync(destPath, buf);
    return true;
  } catch {
    return false;
  }
}

async function scrapeReelsViaPuppeteer() {
  let puppeteer;
  try {
    puppeteer = require('puppeteer');
  } catch {
    try {
      puppeteer = require('puppeteer-core');
    } catch {
      console.log(
        'Puppeteer not installed locally. Run via GitHub Actions or `npm install --no-save puppeteer-core`.'
      );
      return null;
    }
  }

  const chromePath = getChromeExecutablePath();
  const launchOptions = {
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--lang=en-US,en',
    ],
  };
  if (chromePath) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  const existing = getExistingReels();
  fs.mkdirSync(REELS_PUBLIC_DIR, { recursive: true });

  const results = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 420, height: 800 });
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
    );

    for (const id of REEL_IDS) {
      const prev = existing.find((r) => r.id === id) || {
        id,
        handle: 'saanj_resort',
        avatarUrl: '/saanj-agro-tourism-logo.webp',
        coverUrl: '',
        caption: '',
        permalink: `https://www.instagram.com/reel/${id}/`,
      };

      const embedUrl = `https://www.instagram.com/reel/${id}/embed/captioned/`;
      console.log(`Fetching Instagram Reel embed: ${id}...`);

      try {
        await page.goto(embedUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise((r) => setTimeout(r, 1500));

        const extracted = await page.evaluate(() => {
          const handleEl = document.querySelector('.UsernameText, .Header .UsernameText, a.Username span');
          const handle = handleEl ? handleEl.textContent.trim().replace(/^@/, '') : '';

          const normalize = (s) => (s || '').trim().toLowerCase();
          const avatarImgs = Array.from(
            document.querySelectorAll(
              '.Avatar img, a.Avatar img, .CollabAvatarContainer img, .HoverCardProfile img, header img'
            )
          );
          const matchedAvatar =
            avatarImgs.find((img) => normalize(img.getAttribute('alt')) === normalize(handle)) ||
            document.querySelector('.Avatar img, a.Avatar img') ||
            document.querySelector('.CollabAvatar.SecondCollabAvatar img, .HoverCardProfile img, header img');
          const avatarSrc = matchedAvatar ? matchedAvatar.getAttribute('src') || '' : '';

          const coverImg = document.querySelector('img.EmbeddedMediaImage, .EmbeddedMedia img');
          const videoEl = document.querySelector('video');
          const coverSrc =
            (coverImg && coverImg.getAttribute('src')) ||
            (videoEl && videoEl.getAttribute('poster')) ||
            '';

          const captionEl = document.querySelector('.Caption');
          let caption = '';
          if (captionEl) {
            const clone = captionEl.cloneNode(true);
            const authorLink = clone.querySelector('.CaptionUsername');
            if (authorLink) authorLink.remove();
            const commentsLink = clone.querySelector('.CaptionComments');
            if (commentsLink) commentsLink.remove();
            caption = (clone.textContent || '')
              .replace(/\u2014/g, '-')
              .replace(/\s+/g, ' ')
              .trim();
          }

          return { handle, avatarSrc, coverSrc, caption };
        });

        let coverUrl = prev.coverUrl;
        if (extracted.coverSrc) {
          const coverFile = path.join(REELS_PUBLIC_DIR, `${id}.jpg`);
          if (await downloadImage(extracted.coverSrc, coverFile)) {
            coverUrl = `/reels/${id}.jpg`;
          }
        }

        let avatarUrl = prev.avatarUrl;
        if (extracted.avatarSrc) {
          const avatarFile = path.join(REELS_PUBLIC_DIR, `${id}-avatar.jpg`);
          if (await downloadImage(extracted.avatarSrc, avatarFile)) {
            avatarUrl = `/reels/${id}-avatar.jpg`;
          }
        }

        results.push({
          id,
          handle: extracted.handle || prev.handle,
          avatarUrl,
          coverUrl,
          caption: extracted.caption || prev.caption,
          permalink: `https://www.instagram.com/reel/${id}/`,
        });

        console.log(
          `  Synced ${id}: @${extracted.handle || prev.handle} | cover=${coverUrl}`
        );
      } catch (err) {
        console.warn(`  Failed ${id}, retaining previous entry:`, err.message);
        results.push(prev);
      }
    }
  } finally {
    await browser.close();
  }

  return results;
}

async function main() {
  console.log('Saanj Agro Tourism Resort - Instagram Reels Sync Runner');
  const scraped = await scrapeReelsViaPuppeteer();
  if (scraped && scraped.length > 0) {
    fs.writeFileSync(REELS_JSON_PATH, JSON.stringify(scraped, null, 2), 'utf-8');
    console.log(`Updated ${REELS_JSON_PATH} with ${scraped.length} Reels.`);
  } else {
    const existing = getExistingReels();
    console.log(`Fallback active: preserved ${existing.length} Reels.`);
  }
}

main().catch((err) => {
  console.error('Unhandled error in scrape-reels:', err);
  process.exit(0);
});
