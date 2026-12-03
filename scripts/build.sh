#!/bin/bash
# Builds hatePlate for a physical iPhone (no simulator) and prints only a short summary.
# Full log: build/logs/last-build.log
# Signing: uses DEVELOPMENT_TEAM from ios/Config/Local.xcconfig (scripts/setup-signing.sh).
# Without it the app is compiled unsigned (CI, or before the iPhone was ever connected); set UNSIGNED=1 to force that.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCHEME="${SCHEME:-HatePlate}"
LOG_DIR="$ROOT/build/logs"; LOG="$LOG_DIR/last-build.log"
mkdir -p "$LOG_DIR"

# xcodebuild needs full Xcode; fall back to /Applications/Xcode.app if xcode-select points at Command Line Tools.
if ! xcrun --find xcodebuild >/dev/null 2>&1 && [ -d /Applications/Xcode.app ]; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi

cd "$ROOT/ios" || { echo "ios/ not found"; exit 1; }
if command -v xcodegen >/dev/null 2>&1; then
  xcodegen generate --quiet || { echo "xcodegen failed"; exit 1; }
fi

SIGNING=(-allowProvisioningUpdates)
if [ "${UNSIGNED:-0}" = "1" ] || ! grep -qs '^DEVELOPMENT_TEAM *= *[A-Z0-9]' Config/Local.xcconfig; then
  SIGNING=(CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO)
  echo "Building unsigned (no DEVELOPMENT_TEAM in ios/Config/Local.xcconfig)."
fi

xcodebuild \
  -project "$SCHEME.xcodeproj" \
  -scheme "$SCHEME" \
  -configuration Debug \
  -destination 'generic/platform=iOS' \
  -derivedDataPath "$ROOT/build/DerivedData" \
  "${SIGNING[@]}" \
  build >"$LOG" 2>&1
status=$?

# Count unique compiler warnings; skip toolchain noise such as appintentsmetadataprocessor.
warnings=$(grep -E "warning: " "$LOG" | grep -v appintentsmetadataprocessor | sort -u | grep -c . || true)
if [ $status -eq 0 ]; then
  echo "BUILD OK ($warnings warnings). Log: build/logs/last-build.log"
else
  echo "BUILD FAILED. First errors:"
  grep -E "error: " "$LOG" | sed "s|$ROOT/||" | awk '!seen[$0]++' | head -n 15
  echo "Full log: build/logs/last-build.log"
fi
exit $status
