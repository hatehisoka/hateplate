#!/bin/bash
# Builds and installs hatePlate on the user's iPhone (Wi-Fi or cable) and launches it.
# Used by /install and by the launchd job that re-signs the app every 6 days (free Personal Team = 7-day signature).
# Needs a signing team first (scripts/setup-signing.sh) and an iPhone paired with this Mac once by cable.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$ROOT/build/logs"

# xcrun devicectl needs full Xcode; fall back to /Applications/Xcode.app if xcode-select points at Command Line Tools.
if ! xcrun --find devicectl >/dev/null 2>&1 && [ -d /Applications/Xcode.app ]; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi
SCHEME="${SCHEME:-HatePlate}"
BUNDLE_ID="${BUNDLE_ID:-com.hatehisoka.hateplate}"
APP="$ROOT/build/DerivedData/Build/Products/Debug-iphoneos/$SCHEME.app"

notify() { osascript -e "display notification \"$1\" with title \"hatePlate\"" >/dev/null 2>&1 || true; }

if ! grep -qs '^DEVELOPMENT_TEAM *= *[A-Z0-9]' "$ROOT/ios/Config/Local.xcconfig"; then
  echo "No signing team yet. Run scripts/setup-signing.sh first (see docs/PROGRESS.md)."
  notify "Немає команди підпису — див. docs/PROGRESS.md"
  exit 1
fi

# 1. Find the iPhone (CoreDevice identifier)
DEVICE_ID="${DEVICE_ID:-}"
if [ -z "$DEVICE_ID" ]; then
  JSON="$(mktemp)"
  xcrun devicectl list devices --json-output "$JSON" >/dev/null 2>&1
  DEVICE_ID="$(/usr/bin/python3 - "$JSON" <<'PY'
import json, sys
try:
    devices = json.load(open(sys.argv[1]))["result"]["devices"]
except Exception:
    sys.exit(0)
def ok(d):
    hw = d.get("hardwareProperties", {})
    return hw.get("platform") == "iOS" and hw.get("deviceType") == "iPhone"
for d in devices:
    if ok(d) and d.get("connectionProperties", {}).get("tunnelState") in ("connected", "available"):
        print(d["identifier"]); break
else:
    for d in devices:
        if ok(d):
            print(d["identifier"]); break
PY
)"
  rm -f "$JSON"
fi
if [ -z "$DEVICE_ID" ]; then
  echo "iPhone not found. Unlock it, keep it on the same Wi-Fi as the Mac (or connect the cable) and retry."
  notify "iPhone не знайдено — розблокуйте телефон і повторіть"
  exit 1
fi

# 2. Build (re-signs with a fresh 7-day profile)
if ! "$ROOT/scripts/build.sh"; then
  notify "Збірка не вдалася — відкрийте Claude Code"
  exit 1
fi

# 3. Install and launch
if ! xcrun devicectl device install app --device "$DEVICE_ID" "$APP" >/dev/null 2>"$ROOT/build/logs/install.log"; then
  echo "Install failed:"; tail -n 15 "$ROOT/build/logs/install.log"
  notify "Встановлення не вдалося"
  exit 1
fi
xcrun devicectl device process launch --device "$DEVICE_ID" "$BUNDLE_ID" >/dev/null 2>&1 || true
echo "Installed $BUNDLE_ID on $DEVICE_ID"
exit 0
