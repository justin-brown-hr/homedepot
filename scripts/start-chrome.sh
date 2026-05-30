#!/usr/bin/env bash
# Start YOUR normal Chrome with remote debugging (same profile = Astrill + HD access).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=chrome-lib.sh
source "${ROOT}/scripts/chrome-lib.sh"

PORT="${CHROME_DEBUG_PORT:-9222}"
SOURCE_PROFILE="${CHROME_SOURCE_PROFILE_DIR:-$HOME/.config/google-chrome}"
PROFILE="${CHROME_USER_DATA_DIR:-$HOME/.config/google-chrome-cdp}"
PID_FILE="${ROOT}/.chrome-debug.pid"
LOG_FILE="${ROOT}/.chrome-debug.log"

# Chrome refuses remote debugging on the default profile path (port 9222 never listens).
if [[ "$(readlink -f "${PROFILE}" 2>/dev/null || echo "${PROFILE}")" == "$(readlink -f "${SOURCE_PROFILE}" 2>/dev/null || echo "${SOURCE_PROFILE}")" ]]; then
  echo "=============================================="
  echo "  Cannot use ${SOURCE_PROFILE} for remote debugging."
  echo "  Chrome blocks port ${PORT} on the default profile path."
  echo ""
  echo "  Run once:  npm run chrome:sync-profile"
  echo "  Then:      npm run chrome:restart"
  echo "=============================================="
  exit 1
fi

CHROME_BIN="${CHROME_BIN:-}"
if [[ -z "${CHROME_BIN}" ]]; then
  if [[ -x "/opt/google/chrome/google-chrome" ]]; then
    CHROME_BIN="/opt/google/chrome/google-chrome"
  elif command -v google-chrome-stable >/dev/null 2>&1; then
    CHROME_BIN="google-chrome-stable"
  else
    CHROME_BIN="google-chrome"
  fi
fi

check_port() {
  curl -sf -m 3 "http://127.0.0.1:${PORT}/json/version" >/dev/null 2>&1
}

if check_port; then
  echo "Chrome debug is already running on port ${PORT}."
  curl -s "http://127.0.0.1:${PORT}/json/version" | head -c 200
  echo ""
  echo "You can run: npm run ui   (in another terminal)"
  exit 0
fi

if google_chrome_browser_running; then
  echo "=============================================="
  echo "  Chrome is open WITHOUT debug port ${PORT}."
  echo "  Quit ALL Chrome windows, then run:"
  echo "    npm run chrome:restart"
  echo "=============================================="
  exit 1
fi

if [[ ! -f "${PROFILE}/Local State" ]] && [[ -d "${SOURCE_PROFILE}" ]]; then
  echo "First run: copying your Chrome profile (cookies, Astrill)…"
  bash "${ROOT}/scripts/sync-chrome-profile.sh"
fi

if [[ ! -d "${PROFILE}" ]]; then
  echo "Chrome CDP profile not found: ${PROFILE}"
  echo "Run: npm run chrome:sync-profile"
  exit 1
fi

echo "Starting Chrome (background, port ${PORT})"
echo "Binary:  ${CHROME_BIN}"
echo "Profile: ${PROFILE}"
echo ""

# Background by default so Ctrl+C in another terminal does not kill Chrome.
nohup "${CHROME_BIN}" \
  --remote-debugging-port="${PORT}" \
  --user-data-dir="${PROFILE}" \
  --no-first-run \
  --no-default-browser-check \
  >>"${LOG_FILE}" 2>&1 &

echo $! >"${PID_FILE}"
echo "PID $(cat "${PID_FILE}") — log: ${LOG_FILE}"

for i in 1 2 3 4 5 6 7 8 9 10; do
  sleep 1
  if check_port; then
    echo ""
    echo "OK — debug port ${PORT} is ready."
    curl -s "http://127.0.0.1:${PORT}/json/version"
    echo ""
    echo ""
    echo "Next:"
    echo "  1. In Chrome: Astrill on → open a Home Depot PRODUCT page"
    echo "  2. Other terminal: npm run ui"
    echo ""
    echo "Do NOT run: npm run chrome:stop   (until you are done scraping)"
    exit 0
  fi
done

echo ""
echo "Chrome started but port ${PORT} not responding yet."
echo "Check log: tail -20 ${LOG_FILE}"
echo "Or try: npm run chrome:restart"
exit 1
