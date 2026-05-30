import fs from "node:fs";
import path from "node:path";
import { loadUrlList } from "./urlList.js";
import { runScrape } from "./runScrape.js";
import { ensureCsvFile, appendCsvRow } from "./csv.js";

/** @type {{ state: object, listeners: Set<Function> } | null} */
let active = null;

function publicState(state) {
  return {
    running: state.running,
    listFile: state.listFile,
    outFile: state.outFile,
    zip: state.zip,
    total: state.total,
    completed: state.completed,
    succeeded: state.succeeded,
    failed: state.failed,
    currentIndex: state.currentIndex,
    currentUrl: state.currentUrl,
    percent:
      state.total > 0
        ? Math.round((state.completed / state.total) * 100)
        : 0,
    errors: state.errors.slice(-20),
    startedAt: state.startedAt,
    finishedAt: state.finishedAt,
  };
}

function emit() {
  if (!active) return;
  const snapshot = publicState(active.state);
  for (const fn of active.listeners) {
    try {
      fn(snapshot);
    } catch {
      /* ignore */
    }
  }
}

export function getBatchStatus() {
  return active ? publicState(active.state) : null;
}

export function subscribeBatch(listener) {
  if (!active) return () => {};
  active.listeners.add(listener);
  listener(publicState(active.state));
  return () => active?.listeners.delete(listener);
}

export function startBatch({ rootDir, listFile, zip, outDir }) {
  if (active?.state.running) {
    throw new Error("A batch job is already running.");
  }

  const urls = loadUrlList(rootDir, listFile);
  if (!urls.length) {
    throw new Error(`No URLs in ${listFile}`);
  }

  const base = path.basename(listFile, path.extname(listFile));
  const outputDir = outDir || path.join(rootDir, "output");
  fs.mkdirSync(outputDir, { recursive: true });
  const outFile = path.join(outputDir, `fbt-${base}.csv`);

  const state = {
    running: true,
    listFile,
    outFile,
    zip,
    total: urls.length,
    completed: 0,
    succeeded: 0,
    failed: 0,
    currentIndex: 0,
    currentUrl: null,
    errors: [],
    startedAt: Date.now(),
    finishedAt: null,
  };

  active = { state, listeners: new Set() };
  emit();

  (async () => {
    ensureCsvFile(outFile);
    for (let i = 0; i < urls.length; i++) {
      if (!active || active.state !== state) break;

      const url = urls[i];
      state.currentIndex = i + 1;
      state.currentUrl = url;
      emit();

      try {
        const result = await runScrape(url, zip);
        appendCsvRow(outFile, result.originalUrl, result.fbtUrls);
        state.succeeded++;
      } catch (err) {
        state.failed++;
        state.errors.push({
          index: i + 1,
          url,
          error: err.message || String(err),
        });
        appendCsvRow(outFile, url, []);
      }

      state.completed++;
      emit();
    }

    state.running = false;
    state.currentUrl = null;
    state.finishedAt = Date.now();
    emit();
  })().catch((err) => {
    state.running = false;
    state.errors.push({ index: 0, url: "", error: err.message || String(err) });
    state.finishedAt = Date.now();
    emit();
  });

  return publicState(state);
}
