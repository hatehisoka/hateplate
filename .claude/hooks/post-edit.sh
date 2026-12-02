#!/bin/bash
# PostToolUse (Edit|Write): format Swift, regenerate the Xcode project, validate JSON.
HOOK_INPUT="$(cat)"
source "$(dirname "$0")/_json.sh"
path="$(json_get '.tool_input.file_path')"
[ -z "$path" ] || [ ! -f "$path" ] && exit 0

case "$path" in
  *.swift)
    if xcrun --find swift-format >/dev/null 2>&1; then
      xcrun swift-format format --in-place "$path" >/dev/null 2>&1 || true
    fi ;;
  */ios/project.yml)
    if command -v xcodegen >/dev/null 2>&1; then
      if ! out=$(cd "$CLAUDE_PROJECT_DIR/ios" && xcodegen generate --quiet 2>&1); then
        echo "xcodegen failed after editing project.yml:" >&2
        echo "$out" | tail -n 15 >&2
        exit 2
      fi
    fi ;;
  *.json)
    if ! /usr/bin/python3 -m json.tool "$path" >/dev/null 2>&1; then
      echo "Invalid JSON in $path — fix it." >&2
      exit 2
    fi ;;
esac
exit 0
