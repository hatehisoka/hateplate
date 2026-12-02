# hatePlate

Native iOS app (SwiftUI, iOS 26+) that estimates calories from food photos, analyzes body shape from a photo, and connects them in one loop: **body analysis → goals → food diary → progress**. Successor of the PWA hatePlate 1.2 (frozen in `backend/public/`).

Product docs in `docs/` are the source of truth. Read only what the task needs:
- `docs/PROGRESS.md` — where we are, what's next. **Read at the start of every session** (the SessionStart hook prints it).
- `docs/03-prd-mvp.md` — requirements with IDs (`LOG-03`, `BODY-04`…). Every task maps to IDs.
- `docs/04-architecture.md` — modules, data, API v2, tests, build.
- `docs/05-design-system.md` — colors, type, Liquid Glass, components, haptics, voice (approved quips).
- `docs/06-roadmap.md` — milestones M0–M5 and their exit criteria.
- `docs/adr/` — decisions. Don't contradict an ADR silently: propose a new ADR instead.

## The user

- Artur (hatehisoka). Not an iOS developer; cares about the result and the design, not the internals. Builds this as a personal app and a portfolio piece. Budget $0.
- **Talk to him in Ukrainian**, short and plain. Code, comments, commit messages, PR titles — English.
- Don't ask him to make technical choices you can make from the docs. Ask only about product/design taste, and only with 2–3 concrete options.
- When a step needs his hands (cable, tapping "Trust" on iPhone, Mac password, Apple ID), say exactly what to do in one short numbered list, then wait.
- Show visual results: after UI work, install to his iPhone (`/install`) and tell him what to look at.

## Environment (hard constraints)

- MacBook Air M1, **8 GB RAM, 256 GB disk**. Never boot simulators unless asked; build for the physical device. Don't run two `xcodebuild` at once. Clean `~/Library/Developer/Xcode/DerivedData` if disk < 15 GB free.
- iPhone 15 Pro Max on iOS 27, Apple Intelligence available.
- **Free Apple ID (Personal Team)**: app expires after 7 days; no HealthKit, iCloud, push. Don't add capabilities that need a paid account.
- Your training data may predate iOS 26/27 and Xcode 27. **Before using any iOS 26+ API** (Liquid Glass, Foundation Models, new SwiftUI modifiers) or an Xcode/CLI flag you're not sure about, delegate to the `apple-docs-researcher` subagent. Never guess API names.

## Repo map

```
ios/                 project.yml (XcodeGen) · App/ · Features/ · Packages/{HPCore,HPAI,HPPersistence,HPDesign} · Resources/ · UITests/
backend/             Vercel project: api/ (v1 for PWA, v2 for iOS) · schema/ · public/ (frozen PWA) · .vercel/ (never commit)
eval/                accuracy dataset + scripts (docs/07-accuracy-eval.md)
scripts/             build.sh · install-device.sh · launchd/
docs/                product docs + PROGRESS.md
```

## Commands

| What | Command |
|---|---|
| Regenerate Xcode project | `cd ios && xcodegen generate` (automatic after editing `project.yml`) |
| Build for device (short error summary) | `scripts/build.sh` |
| Build + install on iPhone over Wi-Fi | `scripts/install-device.sh` |
| Package tests | `swift test --package-path ios/Packages/<Package>` |
| Backend tests | `cd backend && node --test` |
| Deploy backend | `cd backend && npx vercel --prod` — **only when the user asks** |

Skills (slash commands): `/next`, `/feature <IDs>`, `/build`, `/install`, `/test`, `/review`, `/ship`. Prefer them over ad-hoc sequences.

## Workflow for every task

1. **Orient.** `docs/PROGRESS.md` → the PRD rows for the task's IDs → only the files you need. Use the built-in Explore subagent for broad searches instead of reading many files yourself.
2. **Plan.** Anything touching >3 files or a new screen/module → `ios-architect` subagent first. Show the user a 3–5 line plan in Ukrainian only if it changes the product; otherwise proceed.
3. **Branch.** `feat/<ID>-<slug>` (or `fix/…`, `chore/…`) from `main`.
4. **Build in small vertical slices.** One slice = compiles, runs, has a test or a preview. Commit after each green slice.
5. **Verify.** `/build` must be clean (0 errors, 0 new warnings). Logic changes → `/test`. UI changes → previews in dark + light and Dynamic Type AX5.
6. **Review.** `/review` runs `swift-reviewer` (and `design-reviewer` for UI). Fix every "must fix".
7. **Ship.** `/ship`: update `docs/PROGRESS.md`, conventional commit, push, PR, squash-merge to `main` when CI is green.

Definition of done: requirement IDs satisfied → build clean → tests green → reviewers passed → PROGRESS updated → merged.

## Non-negotiables

- **Secrets:** never read, print, or commit `.env*`, `backend/.vercel/`, API keys, the passcode. The Gemini key exists only in Vercel env vars. The iOS app never contains a key.
- **Generated project:** never edit `*.xcodeproj` by hand. Change `ios/project.yml`.
- **No third-party dependencies** (SPM, npm) without a new ADR approved by the user.
- **Design:** system semantic colors only (`Color.purple` accent), SF Symbols only, New York via `.fontDesign(.serif)` for big titles/numbers, text styles only (no fixed font sizes), Liquid Glass only on navigation/floating controls. No gradients, glows, or colored icon tiles. Details in `.claude/rules/ui-swiftui.md`.
- **Strings:** every user-facing string goes through the String Catalog in `uk` and `en`. Quips only from the approved table in `docs/05-design-system.md`.
- **AI output is untrusted:** validate on the server and again in `HPCore`. Body-goal suggestions below 1500 kcal (male) / 1200 kcal (female) or a deficit > 20% are rejected in code.
- **Body analysis ethics:** no appearance judgments, no generated bodies, adults only, photos not stored without explicit opt-in.
- **Accuracy changes** (prompts, models, food database) need an eval run compared to the previous report (ADR-0009).
- **Git:** never force-push `main`, never commit generated or secret files, never rewrite pushed history.

## Token economy (the user works 1–2 h/day on a limited plan)

- One task per session; `/clear` after `/ship`.
- Keep build/test logs out of the main context: scripts write full logs to `build/logs/` and print only errors. Hand noisy debugging to `build-doctor`.
- Don't re-read files you just wrote. Don't paste large files into chat.
- Prefer subagents for: API research (`apple-docs-researcher`), planning (`ios-architect`), reviews, test writing (`test-engineer`).
