#!/usr/bin/env bash
# Shared helpers — avoid matching Chrome Remote Desktop or Cursor crashpad.

google_chrome_browser_running() {
  pgrep -af '/opt/google/chrome/(google-chrome|chrome) ' 2>/dev/null \
    | grep -v crashpad_handler \
    | grep -v -- '--type=' \
    | grep -q .
}

kill_google_chrome_browser() {
  pkill -f '/opt/google/chrome/chrome ' 2>/dev/null || true
  pkill -f '/opt/google/chrome/google-chrome' 2>/dev/null || true
  sleep 2
}
