---
name: install
description: Build and install the app on the user's iPhone over Wi-Fi (or cable). Use after UI changes or when the user wants to try the app, and whenever the 7-day Personal Team signature is about to expire.
allowed-tools:
  - "Bash(scripts/install-device.sh)"
  - "Bash(scripts/install-device.sh *)"
---

1. Run `scripts/install-device.sh`.
2. If the iPhone is not found: ask the user (Ukrainian, numbered) to unlock the iPhone, be on the same Wi-Fi, and if needed connect the cable once. Then retry once.
3. If signing fails, delegate to `build-doctor`.
4. On success tell the user in one line that the app is on the phone and what to look at.
