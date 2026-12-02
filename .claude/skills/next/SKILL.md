---
name: next
description: Pick the next task from docs/PROGRESS.md and docs/06-roadmap.md, and propose it to the user as one small vertical slice. Use at the start of a session or when the user asks "що далі?".
---

1. Read `docs/PROGRESS.md` and the current milestone in `docs/06-roadmap.md`.
2. Check `git status` and the current branch; if there is unfinished work, propose finishing it first.
3. Choose the single next task that unblocks the most and fits one session (1–2 hours). Respect milestone order: no M(n+1) work while M(n) exit criteria are open.
4. Tell the user in Ukrainian, max 6 lines: what you'll do, which requirement IDs, what he will see at the end, and anything he must do with his hands.
5. Wait for "так" / changes, then run `/feature` with those IDs (or do the M0 step directly).
