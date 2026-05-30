import path from "node:path";

/** Normal Chrome profile (login, Astrill, cookies). */
export function sourceChromeProfileDir() {
  return (
    process.env.CHROME_SOURCE_PROFILE_DIR ||
    path.join(process.env.HOME, ".config", "google-chrome")
  );
}

/**
 * Profile used for remote debugging. Must NOT be the default path or Chrome
 * will not bind port 9222 (see DevTools log).
 */
export function cdpChromeProfileDir() {
  return (
    process.env.CHROME_USER_DATA_DIR ||
    path.join(process.env.HOME, ".config", "google-chrome-cdp")
  );
}

export function isBlockedDefaultProfileDir(dir) {
  const resolved = path.resolve(dir);
  const defaultPath = path.resolve(sourceChromeProfileDir());
  return resolved === defaultPath;
}
