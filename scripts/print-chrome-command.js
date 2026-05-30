#!/usr/bin/env node
import {
  cdpChromeProfileDir,
  sourceChromeProfileDir,
} from "../lib/chromeProfile.js";

const profile = cdpChromeProfileDir();
const source = sourceChromeProfileDir();

console.log(`
Attach to YOUR Chrome (profile copy: extensions + Astrill + cookies)
====================================================================

Chrome will NOT open port 9222 with the default path:
  ${source}

Use the CDP profile instead:
  ${profile}

1. Quit Chrome completely.

2. One-time (copies ${source} → ${profile}):
     npm run chrome:sync-profile

3. Start with remote debugging:
     npm run chrome:restart

   Or manually:
   google-chrome-stable \\
     --remote-debugging-port=9222 \\
     --user-data-dir="${profile}"

4. Open a Home Depot product page in that window (Astrill on).

5. npm run ui

The scraper never opens a second Chrome window.
`);
