#!/usr/bin/env bash
# Quit Chrome and start again with remote debugging.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=chrome-lib.sh
source "${ROOT}/scripts/chrome-lib.sh"

echo "Stopping Chrome…"
kill_google_chrome_browser

rm -f "${ROOT}/.chrome-debug.pid"

exec bash "${ROOT}/scripts/start-chrome.sh"
