#!/usr/bin/env node
import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { getDetailSpec } from "./lib/fixtures.js";
import { compareToExpected } from "./lib/compare.js";
import { runScrape, getChromeModeLabel } from "./lib/runScrape.js";
import {
  checkCdpAvailable,
  getChromeStartInstructions,
  defaultChromeProfileDir,
  sourceChromeProfileDir,
} from "./lib/browser.js";
import {
  SAMPLE_PRODUCT_URL,
  DEFAULT_ZIP,
  EXPECTED_FBT_URLS,
} from "./lib/fixtures.js";
import { URL_LIST_FILES, countUrlList } from "./lib/urlList.js";
import { getBatchStatus, startBatch } from "./lib/batchRun.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3847;
const OUT_CSV = path.join(__dirname, "test_output.csv");
const OUTPUT_DIR = path.join(__dirname, "output");

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", async (_req, res) => {
  const cdp = await checkCdpAvailable();
  res.json({
    ok: true,
    chromeMode: cdp.available ? getChromeModeLabel() : "Not connected",
    attachOnly: true,
    cdp,
    profileDir: defaultChromeProfileDir(),
    sourceProfileDir: sourceChromeProfileDir(),
    chromeHelp: !cdp.available ? getChromeStartInstructions() : null,
  });
});

app.get("/api/sample", (_req, res) => {
  res.json(getDetailSpec());
});

app.post("/api/scrape", async (req, res) => {
  const url = (req.body?.url || "").trim();
  const zip = (req.body?.zip || DEFAULT_ZIP).trim();

  if (!url || !url.includes("homedepot.com")) {
    return res.status(400).json({ error: "Valid Home Depot product URL required." });
  }

  const cdp = await checkCdpAvailable();
  if (!cdp.available) {
    return res.status(503).json({
      ok: false,
      error: "Chrome debug port 9222 is not open. Run: npm run chrome:restart",
      chromeHelp: getChromeStartInstructions(),
      cdp,
    });
  }

  try {
    const result = await runScrape(url, zip);
    res.json({
      ok: true,
      ...result,
      chromeMode: getChromeModeLabel(),
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err.message || String(err),
      chromeMode: getChromeModeLabel(),
    });
  }
});

app.get("/api/batch/lists", (_req, res) => {
  const lists = [
    { id: "part1", file: URL_LIST_FILES.part1, label: "Part 1 (machine 1)" },
    { id: "part2", file: URL_LIST_FILES.part2, label: "Part 2 (machine 2)" },
    { id: "all", file: URL_LIST_FILES.all, label: "All URLs (1.txt)" },
  ].map((item) => ({
    ...item,
    count: countUrlList(__dirname, item.file),
    exists: fs.existsSync(path.join(__dirname, item.file)),
  }));

  res.json({
    lists,
    batch: getBatchStatus(),
    outputDir: OUTPUT_DIR,
  });
});

app.get("/api/batch/status", (_req, res) => {
  res.json({ batch: getBatchStatus() });
});

app.post("/api/batch/start", async (req, res) => {
  const listFile =
    req.body?.listFile || req.body?.file || URL_LIST_FILES.part1;
  const zip = (req.body?.zip || DEFAULT_ZIP).trim();

  const cdp = await checkCdpAvailable();
  if (!cdp.available) {
    return res.status(503).json({
      ok: false,
      error: "Chrome debug port 9222 is not open. Run: npm run chrome:restart",
      chromeHelp: getChromeStartInstructions(),
      cdp,
    });
  }

  if (getBatchStatus()?.running) {
    return res.status(409).json({
      ok: false,
      error: "Batch already running.",
      batch: getBatchStatus(),
    });
  }

  const filePath = path.join(__dirname, listFile);
  if (!fs.existsSync(filePath)) {
    return res.status(400).json({
      ok: false,
      error: `URL list not found: ${listFile}. Run: npm run split:urls`,
    });
  }

  try {
    const batch = startBatch({
      rootDir: __dirname,
      listFile,
      zip,
      outDir: OUTPUT_DIR,
    });
    res.json({ ok: true, batch });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message || String(err) });
  }
});

app.get("/api/batch/download", (req, res) => {
  const name = path.basename(String(req.query?.file || ""));
  if (!name || !name.endsWith(".csv")) {
    return res.status(400).json({ error: "Invalid file" });
  }
  const filePath = path.join(OUTPUT_DIR, name);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found" });
  }
  res.download(filePath, name);
});

app.post("/api/test/run", async (_req, res) => {
  const cdp = await checkCdpAvailable();
  if (!cdp.available) {
    return res.status(503).json({
      ok: false,
      error:
        "Chrome debug port 9222 is not open. Run: npm run chrome:restart — then open a Home Depot product page.",
      chromeHelp: getChromeStartInstructions(),
      cdp,
    });
  }

  try {
    const result = await runScrape(SAMPLE_PRODUCT_URL, DEFAULT_ZIP);
    const comparison = compareToExpected(result.fbtUrls, EXPECTED_FBT_URLS);

    fs.writeFileSync(OUT_CSV, result.csv, "utf8");

    res.json({
      ok: true,
      testName: "detail.md sample (drywall 100321599)",
      sampleUrl: SAMPLE_PRODUCT_URL,
      zip: DEFAULT_ZIP,
      expected: {
        productUrl: SAMPLE_PRODUCT_URL,
        fbtUrls: EXPECTED_FBT_URLS,
      },
      actual: {
        productUrl: result.originalUrl,
        fbtUrls: result.fbtUrls,
        pageTitle: result.pageTitle,
        allFbtFound: result.allFbtFound,
      },
      comparison,
      csv: result.csv,
      csvPath: OUT_CSV,
      chromeMode: getChromeModeLabel(),
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err.message || String(err),
      chromeMode: getChromeModeLabel(),
    });
  }
});

function startServer(port, attemptsLeft = 10) {
  const server = app.listen(port, () => {
    console.log(`Home Depot FBT UI: http://localhost:${port}`);
    console.log(`Chrome mode: ${getChromeModeLabel()}`);
  console.log(
    "Attach only: start YOUR Chrome with  npm run chrome:start  then open a HD product page"
  );
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      if (process.env.PORT) {
        console.error(
          `\nPort ${port} is already in use.\n` +
            `Stop the other process: kill $(lsof -t -i:${port})\n` +
            `Or use another port: PORT=3848 npm run ui\n`
        );
        process.exit(1);
      }
      if (attemptsLeft <= 0) {
        console.error(
          `\nNo free port found near ${PORT}. Stop the old server:\n` +
            `  kill $(lsof -t -i:${PORT})\n`
        );
        process.exit(1);
      }
      console.warn(`Port ${port} in use, trying ${port + 1}…`);
      startServer(port + 1, attemptsLeft - 1);
      return;
    }
    throw err;
  });
}

startServer(PORT);
