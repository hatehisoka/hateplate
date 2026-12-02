# Git & GitHub

- Branches: `feat/<ID>-<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>` from `main`.
- Conventional Commits: `feat(log): add clarifying questions (LOG-04)`. Mention requirement IDs.
- Small commits after each green slice. Squash-merge PRs into `main`.
- PR body: what & why, requirement IDs, screenshots/notes for UI, test evidence.
- Never commit: `*.xcodeproj`, `build/`, `DerivedData`, `.env*`, `backend/.vercel/`, eval photos if the user wants them private.
- Never force-push `main` or rewrite pushed history. Ask before deleting branches with unmerged work.
