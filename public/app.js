const COLUMN_LABELS = [
  "Original Product URL",
  "1st Product URL",
  "2nd Product URL",
  "3rd Product URL",
  "4th Product URL",
  "5th Product URL",
];

let lastCsv = "";
let batchPollTimer = null;
let lastBatchOutFile = null;

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || res.statusText || "Request failed");
  }
  return data;
}

function el(id) {
  return document.getElementById(id);
}

function copyText(text) {
  navigator.clipboard.writeText(text).catch(() => {
    window.prompt("Copy:", text);
  });
}

function setupCopyButtons() {
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = el(btn.dataset.copyTarget);
      copyText(target.href || target.textContent);
    });
  });
}

function fillExpectedTable(spec) {
  el("refZip").textContent = spec.zipCode;
  const link = el("refProductLink");
  link.href = spec.sampleProductUrl;
  link.textContent = spec.sampleProductUrl;

  const tbody = el("expectedTable").querySelector("tbody");
  tbody.innerHTML = "";

  const row = [spec.sampleProductUrl, ...spec.expectedFbtUrls];
  row.forEach((url, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="col-name">${COLUMN_LABELS[i]}</td>
      <td class="url-cell"><a href="${escapeAttr(url)}" target="_blank" rel="noopener">${escapeHtml(url)}</a></td>
    `;
    tbody.appendChild(tr);
  });

  const notes = el("specNotes");
  notes.innerHTML = spec.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

function renderCompare(comparison) {
  const tbody = el("compareTable").querySelector("tbody");
  tbody.innerHTML = "";

  for (const row of comparison.details) {
    const tr = document.createElement("tr");
    const matchClass = row.match ? "match-yes" : "match-no";
    const matchText = row.match ? "✓" : "✗";
    tr.innerHTML = `
      <td>${row.position}</td>
      <td>${row.expectedId ?? "—"}</td>
      <td>${row.actualId ?? "—"}</td>
      <td class="${matchClass}">${matchText}</td>
    `;
    tbody.appendChild(tr);
  }

  if (comparison.extraActual?.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td colspan="4" class="match-no">Extra actual IDs: ${comparison.extraActual.join(", ")}</td>
    `;
    tbody.appendChild(tr);
  }
}

function showResult(containerId, ok, title, bodyHtml) {
  const box = el(containerId);
  box.className = `result ${ok ? "ok" : "err"}`;
  box.innerHTML = `<strong>${escapeHtml(title)}</strong><p>${bodyHtml}</p>`;
  box.classList.remove("hidden");
}

async function loadHealth() {
  try {
    const h = await api("/api/health");
    if (h.cdp?.available) {
      el("chromeStatus").textContent = "Connected to your Chrome (:9222)";
      el("chromeStatus").style.background = "rgba(26, 127, 55, 0.35)";
    } else {
      el("chromeStatus").textContent = "Start Chrome with npm run chrome:start";
      el("chromeStatus").style.background = "rgba(207, 34, 46, 0.45)";
    }
  } catch {
    el("chromeStatus").textContent = "Server offline";
  }
}

async function loadSample() {
  const [spec, health] = await Promise.all([
    api("/api/sample"),
    api("/api/health").catch(() => ({})),
  ]);
  fillExpectedTable(spec);

  const profile = health.profileDir || "$HOME/.config/google-chrome-cdp";
  el("chromeCmd").textContent = `# Quit ALL Chrome windows first, then:
google-chrome-stable \\
  --remote-debugging-port=9222 \\
  --user-data-dir="${profile}"`;

  el("customUrl").value = spec.sampleProductUrl;
  el("customZip").value = spec.zipCode;
}

async function runDetailTest() {
  const btn = el("runTestBtn");
  btn.disabled = true;
  el("testProgress").classList.remove("hidden");
  el("testResult").classList.add("hidden");
  el("compareSection").classList.add("hidden");

  try {
    const data = await api("/api/test/run", { method: "POST", body: "{}" });

    lastCsv = data.csv || "";
    el("csvPreview").textContent = lastCsv;
    renderCompare(data.comparison);
    el("compareSection").classList.remove("hidden");

    const pass = data.comparison.pass;
    showResult(
      "testResult",
      pass,
      pass ? "Test passed" : "Test finished — mismatches",
      `${escapeHtml(data.comparison.message)}<br>
       Page: <em>${escapeHtml(data.actual.pageTitle || "")}</em><br>
       Found ${data.actual.fbtUrls.length} FBT URL(s). CSV saved on server as test_output.csv.`
    );

    if (!pass && !data.actual.fbtUrls.length) {
      el("testResult").className = "result warn";
    }
  } catch (err) {
    showResult("testResult", false, "Scrape failed", escapeHtml(err.message));
  } finally {
    btn.disabled = false;
    el("testProgress").classList.add("hidden");
  }
}

async function runCustomScrape(e) {
  e.preventDefault();
  const url = el("customUrl").value.trim();
  const zip = el("customZip").value.trim();

  el("customProgress").classList.remove("hidden");
  el("customResult").classList.add("hidden");

  try {
    const data = await api("/api/scrape", {
      method: "POST",
      body: JSON.stringify({ url, zip }),
    });

    lastCsv = data.csv || "";
    const list = data.fbtUrls.length
      ? `<ul>${data.fbtUrls.map((u) => `<li><a href="${escapeAttr(u)}" target="_blank" rel="noopener">${escapeHtml(u)}</a></li>`).join("")}</ul>`
      : "<em>No FBT links found (OK per spec).</em>";

    showResult(
      "customResult",
      true,
      `Scraped — ${data.fbtUrls.length} FBT link(s)`,
      `${list}<pre class="csv-preview" style="margin-top:0.75rem">${escapeHtml(data.csv)}</pre>`
    );
  } catch (err) {
    showResult("customResult", false, "Error", escapeHtml(err.message));
  } finally {
    el("customProgress").classList.add("hidden");
  }
}

function downloadCsv() {
  if (!lastCsv) return;
  const blob = new Blob([lastCsv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "test_output.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function updateBatchProgress(batch) {
  if (!batch) return;

  const wrap = el("batchProgressWrap");
  wrap.classList.remove("hidden");

  const pct = batch.percent ?? 0;
  el("batchProgressBar").style.width = `${pct}%`;
  el("batchProgressLabel").textContent = `${batch.completed} / ${batch.total}`;
  el("batchProgressPct").textContent = `${pct}%`;
  el("batchCurrentUrl").textContent = batch.running
    ? `Scraping: ${batch.currentUrl || "…"}`
    : batch.completed
      ? "Finished"
      : "";
  el("batchStatsLine").textContent = `OK: ${batch.succeeded} · Failed: ${batch.failed}${
    batch.outFile ? ` · ${batch.outFile.split("/").pop()}` : ""
  }`;

  el("batchStartBtn").disabled = !!batch.running;

  const errList = el("batchErrors");
  if (batch.errors?.length) {
    errList.classList.remove("hidden");
    errList.innerHTML = batch.errors
      .map(
        (e) =>
          `<li><strong>${e.index}</strong> ${escapeHtml(e.url)} — ${escapeHtml(e.error)}</li>`
      )
      .join("");
  } else {
    errList.classList.add("hidden");
    errList.innerHTML = "";
  }
}

async function loadBatchLists() {
  try {
    const data = await api("/api/batch/lists");
    const counts = el("batchListCounts");
    const parts = data.lists
      .map((l) => `${l.label}: ${l.count} URL(s)${l.exists ? "" : " (missing — run npm run split:urls)"}`)
      .join(" · ");
    counts.textContent = parts;

    if (data.batch) {
      updateBatchProgress(data.batch);
      if (data.batch.running) startBatchPolling();
      else if (data.batch.outFile) showBatchDone(data.batch);
    }
  } catch {
    /* ignore */
  }
}

function stopBatchPolling() {
  if (batchPollTimer) {
    clearInterval(batchPollTimer);
    batchPollTimer = null;
  }
}

function startBatchPolling() {
  stopBatchPolling();
  batchPollTimer = setInterval(async () => {
    try {
      const { batch } = await api("/api/batch/status");
      if (!batch) {
        stopBatchPolling();
        return;
      }
      updateBatchProgress(batch);
      if (!batch.running) {
        stopBatchPolling();
        showBatchDone(batch);
      }
    } catch {
      stopBatchPolling();
    }
  }, 1000);
}

function showBatchDone(batch) {
  lastBatchOutFile = batch.outFile;
  const dl = el("batchDownloadBtn");
  if (batch.outFile) {
    dl.classList.remove("hidden");
    dl.onclick = () => {
      const name = batch.outFile.split("/").pop();
      window.location.href = `/api/batch/download?file=${encodeURIComponent(name)}`;
    };
  }

  showResult(
    "batchResult",
    batch.failed === 0,
    batch.failed === 0 ? "Batch complete" : "Batch complete (some errors)",
    `Scraped ${batch.completed} product(s). CSV: <code>${escapeHtml(batch.outFile?.split("/").pop() || "")}</code>`
  );
}

async function startBatchScrape() {
  const btn = el("batchStartBtn");
  const listFile = el("batchListFile").value;
  const zip = el("batchZip").value.trim();

  btn.disabled = true;
  el("batchResult").classList.add("hidden");
  el("batchDownloadBtn").classList.add("hidden");
  el("batchProgressWrap").classList.remove("hidden");
  updateBatchProgress({
    running: true,
    completed: 0,
    total: 0,
    percent: 0,
    succeeded: 0,
    failed: 0,
    currentUrl: "Starting…",
    errors: [],
  });

  try {
    const data = await api("/api/batch/start", {
      method: "POST",
      body: JSON.stringify({ listFile, zip }),
    });
    updateBatchProgress(data.batch);
    startBatchPolling();
  } catch (err) {
    showResult("batchResult", false, "Batch failed to start", escapeHtml(err.message));
    el("batchProgressWrap").classList.add("hidden");
  } finally {
    btn.disabled = false;
  }
}

async function init() {
  setupCopyButtons();
  el("runTestBtn").addEventListener("click", runDetailTest);
  el("scrapeForm").addEventListener("submit", runCustomScrape);
  el("downloadCsvBtn").addEventListener("click", downloadCsv);
  el("batchStartBtn").addEventListener("click", startBatchScrape);
  el("batchZip").value = "40511";

  await Promise.all([loadHealth(), loadSample(), loadBatchLists()]);
}

init().catch((err) => {
  console.error(err);
  el("chromeStatus").textContent = "Load error";
});
