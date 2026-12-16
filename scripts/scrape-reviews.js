/**
 * Saanj Agro Tourism Resort - Google Maps Reviews Scraper & Syncer
 *
 * Runs automatically via GitHub Actions every 4 hours (or locally) to keep
 * Google reviews, rating score, and total review count synced.
 *
 * Resilience & Fallback Rule:
 * - If scraping succeeds with >= 3 genuine reviews, it updates
 *   `src/data/reviews.json` and `src/data/reviews-summary.json`.
 * - If scraping cannot run or encounters an issue, the script NEVER blanks out
 *   existing files; it keeps the last known good data intact.
 */

const fs = require('node:fs');
const path = require('node:path');

const REVIEWS_FILE_PATH = path.resolve(__dirname, '../src/data/reviews.json');
const SUMMARY_FILE_PATH = path.resolve(__dirname, '../src/data/reviews-summary.json');

// Google Maps Place URL for Saanj Agro Tourism Resort (Feature ID from Google Travel/Maps)
const MAPS_URL =
  'https://www.google.com/maps/place/Saanj+Agro+Tourism+Resort/data=!4m2!3m1!1s0x3be6e21f6a054817:0x8c99e79827b8465e';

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
      process.env.PROGRAMFILES
        ? path.join(process.env.PROGRAMFILES, 'Google\\Chrome\\Application\\chrome.exe')
        : null,
      process.env['PROGRAMFILES(X86)']
        ? path.join(process.env['PROGRAMFILES(X86)'], 'Google\\Chrome\\Application\\chrome.exe')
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

function getExistingReviews() {
  try {
    if (fs.existsSync(REVIEWS_FILE_PATH)) {
      return JSON.parse(fs.readFileSync(REVIEWS_FILE_PATH, 'utf-8'));
    }
  } catch (err) {
    console.warn('Could not read existing reviews:', err.message);
  }
  return [];
}

function getExistingSummary() {
  try {
    if (fs.existsSync(SUMMARY_FILE_PATH)) {
      return JSON.parse(fs.readFileSync(SUMMARY_FILE_PATH, 'utf-8'));
    }
  } catch (err) {
    console.warn('Could not read existing summary:', err.message);
  }
  return { rating: 4.2, userRatingsTotal: 200 };
}

function cleanAndBeautifyGoogleReview(rawText) {
  if (!rawText) {
    return {
      cleanText: '',
      subRatings: null,
      hotelHighlights: [],
      tripType: '',
      travelGroup: '',
    };
  }

  let text = rawText;
  const subRatings = {};
  let hotelHighlights = [];
  let tripType = '';
  let travelGroup = '';

  const tripMatch = text.match(
    /Trip type:?\s*([A-Za-z\s]+?)(?=(Travel group|Rooms:|Service:|Location:|Hotel highlights|$))/i
  );
  if (tripMatch) tripType = tripMatch[1].trim();

  const groupMatch = text.match(
    /Travel group:?\s*([A-Za-z\s]+?)(?=(Trip type|Rooms:|Service:|Location:|Hotel highlights|$))/i
  );
  if (groupMatch) travelGroup = groupMatch[1].trim();

  const roomsMatch = text.match(/Rooms:\s*(\d+)/i);
  if (roomsMatch) subRatings.rooms = parseInt(roomsMatch[1], 10);

  const serviceMatch = text.match(/Service:\s*(\d+)/i);
  if (serviceMatch) subRatings.service = parseInt(serviceMatch[1], 10);

  const locMatch = text.match(/Location:\s*(\d+)/i);
  if (locMatch) subRatings.location = parseInt(locMatch[1], 10);

  const highMatch = text.match(/Hotel highlights:?\s*(.+?)$/i);
  if (highMatch) {
    hotelHighlights = highMatch[1]
      .split(/,\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const metaRegex = /(?:Trip type|Travel group|Rooms:\s*\d|Hotel highlights)/i;
  const idx = text.search(metaRegex);
  if (idx !== -1) {
    text = text.slice(0, idx).trim();
  }

  // Remove trailing "More" artifact if Google truncated text
  text = text.replace(/[\s….]*\bMore\s*$/i, '').trim();

  // Replace em dashes if any appear in scraped text
  text = text.replace(/\u2014/g, '-');
  text = text.replace(/([a-zA-Z])([.!?])([A-Z])/g, '$1$2 $3');

  return {
    cleanText: text.trim(),
    subRatings: Object.keys(subRatings).length ? subRatings : null,
    hotelHighlights,
    tripType,
    travelGroup,
  };
}

function saveReviews(reviews) {
  if (!reviews || !Array.isArray(reviews) || reviews.length < 3) {
    console.log('Scraped reviews count < 3. Retaining existing fallback data.');
    return false;
  }

  const processed = reviews.map((r) => {
    const rawText = r?.review?.text || '';
    const parsed = cleanAndBeautifyGoogleReview(rawText);
    const travelGroup = parsed.travelGroup
      ? parsed.travelGroup.toLowerCase().includes('stay')
        ? parsed.travelGroup
        : `${parsed.travelGroup} Stay`
      : r?.review?.tag || 'Google Review';

    return {
      ...r,
      review: {
        ...r.review,
        text: parsed.cleanText,
        tag: travelGroup,
        highlight: parsed.hotelHighlights[0] || r?.review?.highlight || '',
        subRatings: parsed.subRatings,
        hotelHighlights: parsed.hotelHighlights,
        tripType: parsed.tripType,
        travelGroup: parsed.travelGroup,
      },
    };
  });

  const filtered = processed.filter((r) => {
    const rating = r?.review?.rating || 0;
    const text = r?.review?.text || '';
    const lower = text.toLowerCase();
    return (
      rating >= 5 &&
      text.trim().length >= 20 &&
      !lower.includes('not for stay')
    );
  });

  const seen = new Set();
  const unique = [];
  for (const r of filtered) {
    const key = (r.author?.name || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(r);
  }

  const finalReviews = (unique.length >= 3 ? unique : filtered).slice(0, 15);
  if (finalReviews.length < 3) {
    console.log('Filtered reviews < 3. Retaining existing fallback data.');
    return false;
  }

  fs.writeFileSync(REVIEWS_FILE_PATH, JSON.stringify(finalReviews, null, 2), 'utf-8');
  console.log(`Synced ${finalReviews.length} Google reviews to ${REVIEWS_FILE_PATH}`);
  return true;
}

function updateSummary(rating, userRatingsTotal) {
  const current = getExistingSummary();
  const validRating =
    typeof rating === 'number' && rating >= 3.0 && rating <= 5.0
      ? rating
      : current.rating;
  const validTotal =
    typeof userRatingsTotal === 'number' && userRatingsTotal >= 20
      ? userRatingsTotal
      : current.userRatingsTotal;

  const summary = {
    rating: validRating,
    userRatingsTotal: validTotal,
    lastSynced: new Date().toISOString(),
  };

  fs.writeFileSync(SUMMARY_FILE_PATH, JSON.stringify(summary, null, 2), 'utf-8');
  console.log(`Updated summary: ${summary.rating} (${summary.userRatingsTotal}+ reviews)`);
}

async function scrapeViaPuppeteer() {
  let puppeteer;
  try {
    puppeteer = require('puppeteer');
  } catch {
    try {
      puppeteer = require('puppeteer-core');
    } catch {
      console.log('Puppeteer not installed locally. Run via GitHub Actions or `npm install --no-save puppeteer`.');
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
      '--disable-accelerated-2d-canvas',
      '--disable-gpu',
      '--lang=en-US,en',
    ],
  };

  if (chromePath) {
    console.log(`Using Chrome binary: ${chromePath}`);
    launchOptions.executablePath = chromePath;
  }

  const browser = await puppeteer.launch(launchOptions);

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1366, height: 900 });
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
    );

    console.log('Navigating to Saanj Agro Tourism Resort on Google Maps...');
    await page.goto(MAPS_URL, { waitUntil: 'networkidle2', timeout: 35000 });

    try {
      const consentBtn = await page.$(
        'button[aria-label="Accept all"], form[action*="consent"] button'
      );
      if (consentBtn) {
        await consentBtn.click();
        await new Promise((r) => setTimeout(r, 1200));
      }
    } catch {
      // Ignore
    }

    // Click Reviews tab if present
    try {
      const reviewsTab = await page.$(
        'button[role="tab"][aria-label*="Reviews"], button[aria-label*="Reviews"]'
      );
      if (reviewsTab) {
        await reviewsTab.click();
        await new Promise((r) => setTimeout(r, 2000));
      }
    } catch {
      // Already on reviews or not needed
    }

    try {
      await page.waitForSelector('div[data-review-id], .jftiEf, div.jANrlb', {
        timeout: 15000,
      });
    } catch (e) {
      console.warn('Review container wait timed out:', e.message);
    }

    const summaryData = await page.evaluate(() => {
      let rating = null;
      let userRatingsTotal = null;

      const scoreEl = document.querySelector(
        'div.jANrlb div.fontDisplayLarge, span.fontDisplayLarge, span.ceNzKf'
      );
      if (scoreEl) {
        const val = parseFloat(scoreEl.textContent.trim().replace(',', '.'));
        if (!isNaN(val) && val >= 3.0 && val <= 5.0) rating = val;
      }

      const countEl = document.querySelector(
        'div.jANrlb div.fontBodySmall, span[aria-label*="reviews"], span.fontBodySmall'
      );
      if (countEl) {
        const num = parseInt(countEl.textContent.replace(/[^0-9]/g, ''), 10);
        if (!isNaN(num) && num > 20) userRatingsTotal = num;
      }

      return { rating, userRatingsTotal };
    });

    if (summaryData.rating || summaryData.userRatingsTotal) {
      updateSummary(summaryData.rating, summaryData.userRatingsTotal);
    }

    // Sort by Newest to capture recently added reviews first
    try {
      const sortBtn = await page.$(
        'button[aria-label*="Sort"], button[data-value="Sort"]'
      );
      if (sortBtn) {
        await sortBtn.click();
        await new Promise((r) => setTimeout(r, 800));
        await page.evaluate(() => {
          const items = Array.from(
            document.querySelectorAll('div[role="menuitemradio"], div[role="menuitem"], li')
          );
          const newest = items.find((el) =>
            /newest/i.test(el.textContent || '')
          );
          if (newest) newest.click();
        });
        await new Promise((r) => setTimeout(r, 1800));
      }
    } catch {
      // Ignore if sort menu is unavailable
    }

    // Scroll reviews pane to load additional newest reviews
    try {
      await page.evaluate(async () => {
        const scroller =
          document.querySelector('div.m6QErb.DxyBCb.kA9KIf.dS8AEf') ||
          document.querySelector('div.m6QErb.DxyBCb');
        if (scroller) {
          for (let i = 0; i < 4; i++) {
            scroller.scrollTop = scroller.scrollHeight;
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      });
    } catch {
      // Ignore
    }

    // Expand all "More" review buttons inside the DOM and wait for expansion
    await page.evaluate(() => {
      document
        .querySelectorAll('button.w8nwRe, button[aria-label="See more"], .jftiEf button[aria-expanded="false"]')
        .forEach((btn) => {
          try {
            btn.click();
          } catch {
            // Ignored
          }
        });
    });
    await new Promise((r) => setTimeout(r, 900));

    const reviews = await page.evaluate(() => {
      const cards = document.querySelectorAll('div[data-review-id], .jftiEf');
      const results = [];

      cards.forEach((card) => {
        const nameEl = card.querySelector('.d4r55, .WNxIKb, button.WEBjAf');
        const name = nameEl ? nameEl.textContent.trim() : 'Guest';

        const imgEl = card.querySelector('img.NBa7we, img');
        let profile_url = imgEl ? imgEl.getAttribute('src') || '' : '';
        if (profile_url && profile_url.includes('googleusercontent.com')) {
          profile_url = profile_url.replace(/=w\d+-h\d+[^"]*/, '=s120-c');
        }

        const ratingEl = card.querySelector(
          'span.kvMYJc, span.fzvQIb, [aria-label*="star"], [aria-label*="Star"], [aria-label*="/5"]'
        );
        let rating = 5;
        if (ratingEl) {
          const aria =
            ratingEl.getAttribute('aria-label') || ratingEl.textContent || '';
          const match = aria.match(/(\d+(?:\.\d+)?)/);
          if (match) rating = Math.round(parseFloat(match[1]));
        }

        const textEl = card.querySelector('.wiI7pd, .MyEned');
        const text = textEl ? textEl.textContent.trim() : '';

        const timeEl = card.querySelector('.rsqaWe, .xRkPPb');
        const published = timeEl
          ? timeEl.textContent.replace(/\s*on Google$/i, '').trim()
          : 'recently';

        const badgeEl = card.querySelector('.RfnDt, .WNxIKb');
        const badge = badgeEl ? badgeEl.textContent.trim() : 'Verified Guest';

        if (text && rating >= 5) {
          results.push({
            author: { name, profile_url, badge },
            review: { text, rating, tag: 'Google Review', highlight: '' },
            time: { published },
          });
        }
      });

      return results;
    });

    console.log(`Scraped ${reviews.length} reviews from Google Maps.`);
    return reviews;
  } finally {
    await browser.close();
  }
}

async function main() {
  console.log('Saanj Agro Tourism Resort - Google Reviews Sync Runner');
  let success = false;

  try {
    const reviews = await scrapeViaPuppeteer();
    if (reviews && reviews.length > 0) {
      success = saveReviews(reviews);
    }
  } catch (err) {
    console.warn('Puppeteer scraper error:', err.message);
  }

  const existingReviews = getExistingReviews();
  const existingSummary = getExistingSummary();

  if (success) {
    console.log('Sync cycle completed successfully with fresh live data.');
  } else {
    console.log(
      `Fallback active: preserved ${existingReviews.length} reviews (${existingSummary.rating} / ${existingSummary.userRatingsTotal}+).`
    );
  }
}

main().catch((err) => {
  console.error('Unhandled script error:', err);
  process.exit(0);
});
