/** Expected sample from detail.md (drywall product + 5 FBT URLs). */

export const DEFAULT_ZIP = "40511";

export const SAMPLE_PRODUCT_URL =
  "https://www.homedepot.com/p/USG-Sheetrock-Brand-1-4-in-x-4-ft-x-8-ft-Drywall-14101013408/100321599";

export const EXPECTED_FBT_URLS = [
  "https://www.homedepot.com/p/USG-Sheetrock-Brand-2-1-16-in-x-250-ft-Paper-Drywall-Joint-Tape-382175/100321613?MERCH=REC-_-fbt_test-_-100321599-_-1-_-n/a-_-n/a-_-n/a-_-n/a-_-n/a",
  "https://www.homedepot.com/p/USG-Sheetrock-Brand-4-5-gal-All-Purpose-Ready-Mixed-Joint-Compound-380501/100321605?MERCH=REC-_-fbt_test-_-100321599-_-2-_-n/a-_-n/a-_-n/a-_-n/a-_-n/a",
  "https://www.homedepot.com/p/2-in-x-4-in-x-96-in-2-Premium-Grade-KD-HT-Stud-058449/312528776?MERCH=REC-_-fbt_test-_-100321599-_-3-_-n/a-_-n/a-_-n/a-_-n/a-_-n/a",
  "https://www.homedepot.com/p/ClarkDietrich-1-1-4-in-x-8-ft-Quicksilver-Metal-Corner-Bead-Drywall-741339/203171469?MERCH=REC-_-fbt_test-_-100321599-_-4-_-n/a-_-n/a-_-n/a-_-n/a-_-n/a",
  "https://www.homedepot.com/p/Grip-Rite-6-x-1-5-8-in-2-Phillips-Bugle-Head-Coarse-Thread-Drywall-Screw-1-lb-Box-158CDWS1/100112584?MERCH=REC-_-fbt_test-_-100321599-_-5-_-n/a-_-n/a-_-n/a-_-n/a-_-n/a",
];

export const CSV_COLUMNS = [
  "Original Product URL",
  "1st Product URL",
  "2nd Product URL",
  "3rd Product URL",
  "4th Product URL",
  "5th Product URL",
];

export function getExpectedRow() {
  return [SAMPLE_PRODUCT_URL, ...EXPECTED_FBT_URLS];
}

export function getDetailSpec() {
  return {
    zipCode: DEFAULT_ZIP,
    sampleProductUrl: SAMPLE_PRODUCT_URL,
    expectedFbtUrls: EXPECTED_FBT_URLS,
    csvColumns: CSV_COLUMNS,
    expectedRow: getExpectedRow(),
    notes: [
      "Not every product has Frequently Bought Together — empty FBT columns are OK.",
      "The first FBT item is often the current product; the scraper skips that duplicate.",
      "Use zip code 40511 for store context.",
      "Run Chrome with Astrill, then USE_EXISTING_CHROME=1 npm run ui",
    ],
  };
}
