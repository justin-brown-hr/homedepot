import { openBrowser, getPage, getChromeModeLabel } from "./browser.js";
import { scrapeProductPage } from "./scrapeFbt.js";
import { buildCsvContent } from "./csv.js";

let queue = Promise.resolve();

/** Run one scrape at a time (single Chrome session). */
export function runScrape(productUrl, zipCode) {
  const job = queue.then(() => executeScrape(productUrl, zipCode));
  queue = job.catch(() => {});
  return job;
}

async function executeScrape(productUrl, zipCode) {
  const { browser, context, attached } = await openBrowser();
  try {
    const page = await getPage(context);
    const result = await scrapeProductPage(page, productUrl, zipCode);
    return {
      ...result,
      csv: buildCsvContent(result.originalUrl, result.fbtUrls),
      chromeMode: getChromeModeLabel(),
      chromeAttached: attached,
    };
  } finally {
    // Disconnect only — does not quit your Chrome window.
    await browser.close();
  }
}

export { getChromeModeLabel } from "./browser.js";
