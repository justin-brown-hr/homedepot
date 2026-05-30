import { chromium } from "playwright";
import {
  cdpChromeProfileDir,
  isBlockedDefaultProfileDir,
  sourceChromeProfileDir,
} from "./chromeProfile.js";

const DEFAULT_CDP = "http://127.0.0.1:9222";
const CDP_TIMEOUT_MS = 15000;

/** Chrome user-data-dir for remote debugging (copy of your normal profile). */
export function defaultChromeProfileDir() {
  return cdpChromeProfileDir();
}

export { sourceChromeProfileDir, cdpChromeProfileDir };

export function wantsExistingChrome() {
  return process.env.ALLOW_LAUNCH_CHROME !== "1";
}

export function getChromeModeLabel() {
  return `Your Chrome (${process.env.CHROME_CDP_URL || DEFAULT_CDP})`;
}

export function getChromeStartInstructions() {
  const profile = defaultChromeProfileDir();
  const blocked =
    isBlockedDefaultProfileDir(profile) ||
    isBlockedDefaultProfileDir(sourceChromeProfileDir());
  const profileNote = blocked
    ? "\n   Do NOT use ~/.config/google-chrome — Chrome will not open port 9222.\n"
    : "";
  return (
    "Use the Chrome window started for scraping (copy of your profile + Astrill).\n\n" +
    "1. Quit Chrome completely (all windows).\n" +
    "2. Turn on Astrill (US).\n" +
    "3. One-time copy of your profile (if you have not yet):\n\n" +
    "     npm run chrome:sync-profile\n\n" +
    "4. Start Chrome with remote debugging:\n\n" +
    `   google-chrome-stable \\\n` +
    `     --remote-debugging-port=9222 \\\n` +
    `     --user-data-dir="${profile}"\n` +
    profileNote +
    "\n   Or: npm run chrome:restart\n\n" +
    "5. In that Chrome, open a Home Depot product page and confirm it loads.\n" +
    "6. Other terminal: npm run ui\n\n" +
    "7. Check: npm run chrome:check\n\n" +
    "Keep Chrome running — do not Ctrl+C npm run chrome:start.\n\n" +
    "The scraper only attaches to this Chrome. It never opens a second browser " +
    "(a second browser is blocked on product pages)."
  );
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function tryConnectOverCDP(cdpUrl) {
  let lastErr;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const browser = await chromium.connectOverCDP(cdpUrl, {
        timeout: CDP_TIMEOUT_MS,
      });
      return await finishCdpConnect(browser, cdpUrl);
    } catch (err) {
      lastErr = err;
      if (attempt < 5 && /ECONNREFUSED|9222|connectOverCDP/i.test(err.message)) {
        await sleep(2000);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function finishCdpConnect(browser, cdpUrl) {
  const context = browser.contexts()[0];
  if (!context) {
    await browser.close();
    throw new Error(
      `Chrome at ${cdpUrl} has no open window. Open a Home Depot product page in that Chrome, then retry.`
    );
  }
  return { browser, context, attached: true };
}

/**
 * Attach only — never launch a new Chrome (new instances get blocked on PDP).
 */
export async function openBrowser() {
  const cdpUrl = process.env.CHROME_CDP_URL || DEFAULT_CDP;

  if (process.env.ALLOW_LAUNCH_CHROME === "1") {
    throw new Error(
      "Launching Chrome from code is disabled for Home Depot (product pages block it). " +
        "Remove ALLOW_LAUNCH_CHROME=1 and attach to your Chrome on port 9222 instead."
    );
  }

  try {
    return await tryConnectOverCDP(cdpUrl);
  } catch (err) {
    throw new Error(
      `Cannot connect to your Chrome at ${cdpUrl}.\n\n${getChromeStartInstructions()}\n\n` +
        `Error: ${err.message}`
    );
  }
}

/** Prefer a tab that is already on homedepot.com (your working session). */
export async function getPage(context) {
  const pages = context.pages();
  for (const page of pages) {
    const url = page.url();
    if (url.includes("homedepot.com")) {
      return page;
    }
  }
  if (pages.length) {
    return pages[0];
  }
  return context.newPage();
}

export async function checkCdpAvailable(
  cdpUrl = process.env.CHROME_CDP_URL || DEFAULT_CDP
) {
  try {
    const base = cdpUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/json/version`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return { available: false, cdpUrl };
    const data = await res.json();
    return {
      available: true,
      cdpUrl,
      browser: data.Browser || data.browser || "Chrome",
    };
  } catch {
    return { available: false, cdpUrl };
  }
}
