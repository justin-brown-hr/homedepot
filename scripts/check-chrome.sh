#!/usr/bin/env bash
PORT="${CHROME_DEBUG_PORT:-9222}"
if curl -sf -m 3 "http://127.0.0.1:${PORT}/json/version"; then
  echo ""
  echo "Chrome debug OK on port ${PORT}"
  exit 0
fi
echo "NOT connected — port ${PORT} closed."
echo "Run: npm run chrome:restart"
exit 1
