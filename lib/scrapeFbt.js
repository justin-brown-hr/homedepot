const FBT_HEADING = /frequently\s+bought\s+together/i;
const FBT_MERCH_RE = /MERCH=REC-_-fbt/i;
const ITEM_ID_RE = /\/(\d{6,})(?:\?|$)/;

/** Home Depot RecsFBT widget (see #thd-recs-fbt / #fbt-carousel on PDP). */
const FBT_ROOT_SELECTORS = [
  "#fbt-carousel",
  "section#thd-recs-fbt",
  '[data-component*="RecsFBT"]',
  '[data-component*="thd-recs-fbt"]',
];

export function extractItemId(url) {
  const match = url.match(ITEM_ID_RE);
  return match ? match[1] : null;
}

function normalizeUrl(href) {
  if (!href) return null;
  const base = href.startsWith("http")
    ? href
    : `https://www.homedepot.com${href}`;
  return base.split("#")[0];
}

export async function setZipCode(page, zipCode) {
  await page.goto("https://www.homedepot.com/", {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(2000);
  await page.goto(`https://www.homedepot.com/?storeZip=${zipCode}`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(1500);
}

async function locateFbtRoot(page) {
  for (const selector of FBT_ROOT_SELECTORS) {
    const loc = page.locator(selector).first();
    if (await loc.count()) return loc;
  }
  const byHeading = page.getByRole("heading", { name: FBT_HEADING }).first();
  if (await byHeading.count()) {
    const section = byHeading.locator(
      'xpath=ancestor::section[contains(@id,"fbt") or contains(@id,"recs")][1] | ancestor::div[@id="fbt-carousel"][1]'
    );
    if (await section.count()) return section.first();
  }
  return null;
}

/**
 * Only links from the RecsFBT carousel with MERCH=REC-_-fbt (not other rec widgets).
 */
export async function collectFbtLinks(page) {
  const root = await locateFbtRoot(page);
  if (!root) return [];

  await root.scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);

  try {
    await root
      .locator('a[href*="MERCH=REC-_-fbt"]')
      .first()
      .waitFor({ state: "attached", timeout: 15000 });
  } catch {
    return [];
  }

  const links = [];
  const seen = new Set();

  const anchors = root.locator('a[href*="MERCH=REC-_-fbt"]');
  for (const anchor of await anchors.all()) {
    const href = await anchor.getAttribute("href");
    const url = normalizeUrl(href);
    if (!url || !FBT_MERCH_RE.test(url) || seen.has(url)) continue;
    seen.add(url);
    links.push(url);
  }

  return links;
}

export function filterFbtLinks(links, productItemId) {
  const fbtOnly = links.filter((l) => FBT_MERCH_RE.test(l));
  const out = [];
  for (const link of fbtOnly) {
    const id = extractItemId(link);
    if (productItemId && id === productItemId && !out.length) continue;
    out.push(link);
  }
  return out.slice(0, 5);
}

export async function scrapeProductPage(page, productUrl, zipCode) {
  const itemId = extractItemId(productUrl);

  await setZipCode(page, zipCode);

  await page.goto(productUrl, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(3000);

  const title = await page.title();
  const body = await page.content();
  if (/error page/i.test(title) || /something went wrong/i.test(body)) {
    throw new Error("Home Depot showed an error page — check VPN / store zip.");
  }

  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 1000);
    await page.waitForTimeout(700);
  }

  try {
    await page.locator("#thd-recs-fbt, #fbt-carousel").first().scrollIntoViewIfNeeded({
      timeout: 20000,
    });
  } catch {
    try {
      await page
        .getByRole("heading", { name: FBT_HEADING })
        .first()
        .scrollIntoViewIfNeeded({ timeout: 10000 });
    } catch {
      /* no FBT block */
    }
  }

  await page.waitForTimeout(2000);

  const allLinks = await collectFbtLinks(page);
  const fbtUrls = filterFbtLinks(allLinks, itemId);

  return {
    originalUrl: productUrl,
    fbtUrls,
    allFbtFound: allLinks,
    pageTitle: title,
    hasFbtSection: allLinks.length > 0,
  };
}

export function toCsvRow(originalUrl, fbtUrls) {
  const cells = [originalUrl, ...fbtUrls];
  while (cells.length < 6) cells.push("");
  return cells.slice(0, 6);
}

export const CSV_HEADER = [
  "Original Product URL",
  "1st Product URL",
  "2nd Product URL",
  "3rd Product URL",
  "4th Product URL",
  "5th Product URL",
];
