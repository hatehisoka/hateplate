#!/bin/bash
# Builds hatePlate for a physical iPhone (no simulator) and prints only a short summary.
# Full log: build/logs/last-build.log
# NOTE (M0): scheme/project names are finalized when ios/project.yml is created.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCHEME="${SCHEME:-HatePlate}"
LOG_DIR="$ROOT/build/logs"; LOG="$LOG_DIR/last-build.log"
mkdir -p "$LOG_DIR"

cd "$ROOT/ios" || { echo "ios/ not found"; exit 1; }
if command -v xcodegen >/dev/null 2>&1; then
  xcodegen generate --quiet || { echo "xcodegen failed"; exit 1; }
fi

xcodebuild \
  -project "$SCHEME.xcodeproj" \
  -scheme "$SCHEME" \
  -configuration Debug \
  -destination 'generic/platform=iOS' \
  -derivedDataPath "$ROOT/build/DerivedData" \
  -allowProvisioningUpdates \
  build >"$LOG" 2>&1
status=$?

warnings=$(grep -cE "warning: " "$LOG" || true)
if [ $status -eq 0 ]; then
  echo "BUILD OK ($warnings warnings). Log: build/logs/last-build.log"
else
  echo "BUILD FAILED. First errors:"
  grep -E "error: " "$LOG" | sed "s|$ROOT/||" | awk '!seen[$0]++' | head -n 15
  echo "Full log: build/logs/last-build.log"
fi
exit $status
