#!/bin/bash
# Installs (or reinstalls) the launchd job that reinstalls hatePlate on the iPhone every 6 days.
# Usage: scripts/launchd/setup.sh          install and load the job
#        scripts/launchd/setup.sh --run    also run it once now (manual check)
#        scripts/launchd/setup.sh --remove unload and delete the job
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LABEL="com.hatehisoka.hateplate.reinstall"
DEST="$HOME/Library/LaunchAgents/$LABEL.plist"
DOMAIN="gui/$(id -u)"

launchctl bootout "$DOMAIN/$LABEL" >/dev/null 2>&1 || true

if [ "${1:-}" = "--remove" ]; then
  rm -f "$DEST"
  echo "Removed $LABEL"
  exit 0
fi

mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
sed -e "s|__REPO__|$ROOT|g" -e "s|__HOME__|$HOME|g" \
  "$ROOT/scripts/launchd/$LABEL.plist" >"$DEST"
plutil -lint "$DEST" >/dev/null || { echo "Invalid plist: $DEST"; exit 1; }
launchctl bootstrap "$DOMAIN" "$DEST" || { echo "launchctl bootstrap failed"; exit 1; }
echo "Loaded $LABEL (every 6 days). Log: ~/Library/Logs/hateplate-reinstall.log"

if [ "${1:-}" = "--run" ]; then
  launchctl kickstart -k "$DOMAIN/$LABEL"
  echo "Started once now — check the log in a minute or two."
fi
