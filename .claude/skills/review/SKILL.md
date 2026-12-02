---
name: review
description: Review the current branch before shipping — runs swift-reviewer, plus design-reviewer if UI files changed. Use before /ship or when the user asks for a review.
---

1. `git diff main...HEAD --stat` to see the scope (include uncommitted changes).
2. Run the `swift-reviewer` subagent. If any file under `ios/Features`, `ios/App`, or `ios/Packages/HPDesign` changed, run `design-reviewer` in parallel.
3. Merge their findings into one list: Must fix / Should fix / Polish. Fix all Must fix items now, rebuild, and re-run only the reviewer that flagged them.
4. Summarize to the user in Ukrainian in ≤ 4 lines only if something affects the product or design.
