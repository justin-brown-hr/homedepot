#!/usr/bin/env node
/**
 * CLI test — detail.md sample URL vs expected FBT URLs
 * USE_EXISTING_CHROME=1 npm test
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SAMPLE_PRODUCT_URL,
  DEFAULT_ZIP,
  EXPECTED_FBT_URLS,
  getDetailSpec,
} from "./lib/fixtures.js";
import { compareToExpected } from "./lib/compare.js";
import { runScrape, getChromeModeLabel } from "./lib/runScrape.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_CSV = path.join(__dirname, "test_output.csv");
const url = process.argv[2] || SAMPLE_PRODUCT_URL;
const compareOnly = process.argv.includes("--compare-only");

function printExpected() {
  const spec = getDetailSpec();
  console.log("=== detail.md reference (expected) ===\n");
  console.log(`Zip:          ${spec.zipCode}`);
  console.log(`Product URL:  ${spec.sampleProductUrl}\n`);
  console.log("Expected FBT URLs:");
  spec.expectedFbtUrls.forEach((u, i) => console.log(`  ${i + 1}. ${u}`));
  console.log("");
}

async function main() {
  printExpected();

  if (compareOnly) {
    console.log("(compare-only mode — no scrape)\n");
    process.exit(0);
  }

  console.log(`Chrome:       ${getChromeModeLabel()} (attach only — your window on :9222)`);
  console.log(`Scraping:     ${url}\n`);

  const result = await runScrape(url, DEFAULT_ZIP);
  fs.writeFileSync(OUT_CSV, result.csv, "utf8");

  const comparison = compareToExpected(
    result.fbtUrls,
    url === SAMPLE_PRODUCT_URL ? EXPECTED_FBT_URLS : []
  );

  console.log(`Page title:   ${result.pageTitle}\n`);
  console.log("=== Actual scrape ===\n");
  if (!result.fbtUrls.length) {
    console.log("  (no FBT URLs found)\n");
  } else {
    result.fbtUrls.forEach((u, i) => console.log(`  ${i + 1}. ${u}`));
    console.log("");
  }

  if (url === SAMPLE_PRODUCT_URL) {
    console.log("=== Compare to detail.md ===\n");
    console.log(`  ${comparison.message}`);
    for (const row of comparison.details) {
      const mark = row.match ? "OK" : "MISS";
      console.log(
        `  [${mark}] #${row.position} expected=${row.expectedId} actual=${row.actualId ?? "—"}`
      );
    }
    console.log("");
  }

  console.log(`CSV written:  ${OUT_CSV}`);

  process.exit(url === SAMPLE_PRODUCT_URL ? (comparison.pass ? 0 : 1) : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
