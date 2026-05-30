#!/usr/bin/env bash
# Copy your normal Chrome profile into the CDP profile (extensions, cookies, Astrill).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=chrome-lib.sh
source "${ROOT}/scripts/chrome-lib.sh"

SOURCE="${CHROME_SOURCE_PROFILE_DIR:-$HOME/.config/google-chrome}"
DEST="${CHROME_USER_DATA_DIR:-$HOME/.config/google-chrome-cdp}"

if [[ ! -d "${SOURCE}" ]]; then
  echo "Source profile not found: ${SOURCE}"
  exit 1
fi

if google_chrome_browser_running; then
  echo "Quit ALL Google Chrome windows first, then run: npm run chrome:sync-profile"
  exit 1
fi

mkdir -p "${DEST}"
echo "Syncing ${SOURCE} → ${DEST}"

rsync -a \
  --exclude='SingletonLock' \
  --exclude='SingletonSocket' \
  --exclude='SingletonCookie' \
  --exclude='RunningChromeVersion' \
  "${SOURCE}/" "${DEST}/"

echo "Done. Start debug Chrome: npm run chrome:restart"
