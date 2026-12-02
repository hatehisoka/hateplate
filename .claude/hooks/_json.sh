#!/bin/bash
# Reads a field from the hook's JSON input (stdin saved to $HOOK_INPUT). Usage: json_get '.tool_input.file_path'
json_get() {
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$HOOK_INPUT" | jq -r "$1 // empty" 2>/dev/null
  else
    printf '%s' "$HOOK_INPUT" | /usr/bin/python3 -c '
import json,sys
d=json.load(sys.stdin)
for k in sys.argv[1].lstrip(".").split("."):
    d=d.get(k) if isinstance(d,dict) else None
print(d if d is not None else "")' "$1" 2>/dev/null
  fi
}
