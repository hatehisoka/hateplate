---
name: ship
description: Finish a task — update docs/PROGRESS.md, commit, push, open a PR, and squash-merge when checks pass. Use when a task is done and reviewed.
disable-model-invocation: true
---

1. Make sure `scripts/build.sh` is clean and `/test` passes (if logic changed).
2. Update `docs/PROGRESS.md`: move the task to done (short line), set the next task, note blockers. Add a line to `CHANGELOG.md` under "Unreleased".
3. Commit with a Conventional Commit message that mentions requirement IDs.
4. `git push -u origin HEAD`, then `gh pr create --fill` (title with IDs; body: what/why, IDs, how verified).
5. Wait for CI (`gh pr checks --watch`). If green: `gh pr merge --squash --delete-branch`, `git switch main && git pull`.
6. Tell the user in Ukrainian, ≤ 3 lines: what shipped and what's next. Suggest `/clear` before the next task.
