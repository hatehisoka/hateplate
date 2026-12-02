---
name: test
description: Run all tests (Swift packages and backend) and report a short summary. Use before /ship or when the user asks.
allowed-tools:
  - "Bash(swift test *)"
  - "Bash(node --test)"
  - "Bash(node --test *)"
---

1. For each package in `ios/Packages/*` that has tests: `swift test --package-path <pkg> 2>&1 | tail -25`.
2. In `backend/`: `node --test 2>&1 | tail -25`.
3. Report: per suite pass/fail counts; for failures file:line and assertion. If failures need investigation, hand them to `test-engineer`.
