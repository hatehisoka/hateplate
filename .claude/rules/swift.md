---
paths:
  - "ios/**/*.swift"
---

# Swift code rules

- Swift 6 language mode, strict concurrency complete. Zero concurrency warnings.
- ViewModels: `@Observable @MainActor final class`. No `ObservableObject`/`@Published` in new code.
- Async work with `async/await` and structured concurrency. No `DispatchQueue` unless an API demands it. Cancel tasks tied to views with `.task {}`.
- Dependencies are injected through protocols (`FoodAnalyzer`, `MealStore`…) via initializers or `@Environment`. Features never import `SwiftData` or `URLSession` directly — go through `HPPersistence` / `HPAI`.
- `HPCore` imports only Foundation. Pure functions, value types, fully unit-tested.
- No force unwraps (`!`) or `try!` outside tests and previews. Model errors as typed enums with user-facing messages in the String Catalog.
- Every SwiftUI view file has at least one `#Preview` (dark + light where it matters), using `MockAnalyzer` / in-memory stores.
- Files under ~300 lines; one main type per file; file named after the type.
- Naming: `UpperCamelCase` types, `lowerCamelCase` members, no Hungarian prefixes except the `HP` package prefix.
- Units in names when ambiguous: `grams`, `kcal`, `heightCm`, `weightKg`.
- Numbers shown to users go through `FormatStyle` with the current locale; never string-interpolate raw Doubles.
