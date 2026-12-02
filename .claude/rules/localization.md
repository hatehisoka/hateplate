---
paths:
  - "ios/**/*.swift"
  - "ios/**/*.xcstrings"
---

# Localization

- Every user-facing string: `String(localized:)` / `LocalizedStringKey` with a stable key and a comment for translators. No hard-coded UI text.
- Both `uk` and `en` translations are added in the same change. A key without both translations is a bug.
- Plurals via String Catalog plural variants (Ukrainian needs one/few/many/other).
- Dates, numbers, energy and mass via `FormatStyle` / `Measurement` with the current locale.
- Quips: keys `quip.*` exactly as listed in `docs/05-design-system.md`. Don't invent new quips.
- The backend receives `Accept-Language` so food names and reports come back in the UI language.
