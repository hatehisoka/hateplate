#!/bin/bash
# SessionStart: gives Claude the current progress, git state and disk space.
cd "$CLAUDE_PROJECT_DIR" 2>/dev/null || exit 0
echo "=== docs/PROGRESS.md ==="
head -n 70 docs/PROGRESS.md 2>/dev/null || echo "(no PROGRESS.md yet)"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "=== git ==="
  echo "branch: $(git branch --show-current)"
  git status --short | head -n 20
fi
free_gb=$(df -g / 2>/dev/null | awk 'NR==2 {print $4}')
if [ -n "$free_gb" ] && [ "$free_gb" -lt 15 ]; then
  echo "WARNING: only ${free_gb} GB free on disk. Clean ~/Library/Developer/Xcode/DerivedData before building."
fi
exit 0
