#!/usr/bin/env bash
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PID_FILE="${ROOT}/.chrome-debug.pid"
if [[ -f "${PID_FILE}" ]]; then
  kill "$(cat "${PID_FILE}")" 2>/dev/null && echo "Stopped debug Chrome." || true
  rm -f "${PID_FILE}"
else
  echo "No .chrome-debug.pid — use pkill if needed."
fi
