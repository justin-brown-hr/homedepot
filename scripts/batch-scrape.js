#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkCdpAvailable } from "../lib/browser.js";
import { startBatch, subscribeBatch, getBatchStatus } from "../lib/batchRun.js";
import { DEFAULT_ZIP } from "../lib/fixtures.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const listFile = arg("file", process.env.URL_LIST_FILE || "1.txt");
const zip = arg("zip", process.env.ZIP || DEFAULT_ZIP);

function renderBar(percent, width = 30) {
  const filled = Math.round((percent / 100) * width);
  return "[" + "#".repeat(filled) + "-".repeat(width - filled) + "]";
}

async function main() {
  const cdp = await checkCdpAvailable();
  if (!cdp.available) {
    console.error("Chrome debug port 9222 not open. Run: npm run chrome:restart");
    process.exit(1);
  }

  if (getBatchStatus()?.running) {
    console.error("Batch already running (UI or another terminal).");
    process.exit(1);
  }

  console.log(`Batch scrape: ${listFile}  zip=${zip}\n`);

  startBatch({ rootDir: root, listFile, zip });

  await new Promise((resolve) => {
    subscribeBatch((s) => {
      process.stdout.write(
        `\r${renderBar(s.percent)} ${s.completed}/${s.total} (${s.percent}%) ok=${s.succeeded} fail=${s.failed}   `
      );
      if (!s.running) {
        console.log(`\n\nDone. CSV: ${s.outFile}`);
        if (s.errors.length) {
          console.log("\nErrors:");
          for (const e of s.errors) {
            console.log(`  [${e.index}] ${e.url}\n      ${e.error}`);
          }
        }
        resolve();
      }
    });
  });
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
