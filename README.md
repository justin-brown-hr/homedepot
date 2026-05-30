# Home Depot FBT Scraper (Node + your Chrome)

Scrapes **Frequently Bought Together** URLs by attaching to **your** Google Chrome — the same cookies, extensions (Astrill), and Home Depot access as your normal browser.

**The scraper never opens a second Chrome.** A new automated browser is blocked on product detail pages.

## Setup

```bash
npm install
```

### 1. Quit Chrome completely

Close every Chrome window.

### 2. Copy your profile (one-time)

Chrome **will not** open remote debugging on the default path `~/.config/google-chrome` (port 9222 stays closed). Use a copy:

```bash
npm run chrome:sync-profile
```

This copies to `~/.config/google-chrome-cdp` (extensions, cookies, Astrill settings).

### 3. Start Chrome with remote debugging

```bash
npm run chrome:restart
```

Verify:

```bash
npm run chrome:check
```

### 4. Verify Home Depot in that Chrome window

- Astrill on (US)
- Open a **product detail page** (not only the homepage)

### 5. Start the UI

```bash
npm run ui
```

Open http://localhost:3847

## Web UI

- **Reference test** — expected URLs from `detail.md`
- **Run live test** — scrapes using your open Chrome tab
- **Scrape any product** — custom URL

## Two machines (split `1.txt`)

```bash
npm run split:urls          # creates 1-part1.txt + 1-part2.txt
```

| Machine | URL file | UI | CLI |
|--------|----------|-----|-----|
| 1 | `1-part1.txt` | Batch → Part 1 | `npm run batch:1` |
| 2 | `1-part2.txt` | Batch → Part 2 | `npm run batch:2` |

Output CSV: `output/fbt-1-part1.csv` and `output/fbt-1-part2.csv` (merge the two files for the full run).

## CLI

```bash
npm test
npm run test:expected   # print expected URLs only
npm run batch           # all URLs in 1.txt
```

## Troubleshooting

| Problem | Fix |
|--------|-----|
| `ECONNREFUSED 127.0.0.1:9222` | Use `google-chrome-cdp` profile, not default — run `npm run chrome:sync-profile` then `npm run chrome:restart` |
| Port still closed after start | Log shows *"non-default data directory"* — you used `~/.config/google-chrome`; switch to `chrome-cdp` |
| Killed Chrome with Ctrl+C | Run `npm run chrome:restart` again (Chrome runs in background) |
| Product page error in scraper | Do not use code-launched Chrome; use attach steps above |
| Refresh cookies/Astrill | Quit Chrome, `npm run chrome:sync-profile`, `npm run chrome:restart` |

Check debug Chrome: `curl -s http://127.0.0.1:9222/json/version`
