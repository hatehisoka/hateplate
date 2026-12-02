---
name: feature
description: Implement requirement IDs from docs/03-prd-mvp.md end to end — plan, branch, slices, build, tests, review, ship. Use when the user names IDs or approves a task from /next.
argument-hint: "[REQ-IDs, e.g. LOG-03 LOG-04]"
---

Implement: $ARGUMENTS

1. Read the PRD rows for these IDs and `docs/PROGRESS.md`. Mark the task "in progress" in PROGRESS.
2. If the change touches >3 files, a new screen/module, the SwiftData schema or the API contract → ask the `ios-architect` subagent for a plan. If it relies on an iOS 26+ API you are not certain about → ask `apple-docs-researcher` first.
3. `git switch -c feat/<first-id>-<slug>` from an up-to-date `main`.
4. Implement slice by slice. After each slice: `scripts/build.sh` clean, relevant tests or previews, commit (`feat(<area>): … (<IDs>)`).
5. New logic → have `test-engineer` cover it. UI → check previews in dark/light and AX5.
6. Run `/review`; fix all "Must fix".
7. If UI changed, run `/install` and tell the user (in Ukrainian, ≤ 5 lines) what to try on the iPhone.
8. Finish with `/ship`.
