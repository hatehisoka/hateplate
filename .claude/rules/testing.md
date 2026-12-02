---
paths:
  - "ios/Packages/**/Tests/**"
  - "ios/UITests/**"
  - "backend/**/*.test.mjs"
---

# Testing

- Swift Testing (`import Testing`, `@Test`, `#expect`) for package tests. Parameterized tests for tables of inputs.
- Must be covered: nutrition math (match PWA 1.2 results), validation/clamping, DTO decoding of `backend/schema/examples`, statistics (streaks, averages), PWA import, SwiftData migrations.
- UI tests only for the critical paths in docs/04-architecture.md, always with `MockAnalyzer`; no network in tests.
- Backend: `node --test` with a fake `fetch` for the model chain and error paths.
- A bug fix starts with a failing test.
