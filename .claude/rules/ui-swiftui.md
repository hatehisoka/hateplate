---
paths:
  - "ios/Features/**"
  - "ios/App/**"
  - "ios/Packages/HPDesign/**"
---

# UI rules (short version of docs/05-design-system.md)

- Dark-first: design and check in dark, then light. Follow the system appearance.
- Colors: semantic system colors only. Accent = `Color.purple`. Macros: protein `accent`, fat `systemGray`, carbs `systemGray3`. Over-goal: `systemOrange`. Confidence: green/orange/red **plus a word**. No hex in feature code; tokens live in `HPDesign`.
- Type: text styles only. Big titles and big numbers use `.fontDesign(.serif)` (New York) + `.monospacedDigit()` for numbers. Quips: New York italic. Everything else SF Pro.
- Icons: SF Symbols only, tinted `accent` or `secondary`. **No colored square tiles behind icons.**
- Liquid Glass (`glassEffect`, `GlassEffectContainer`, `glassEffectID`) only for the tab bar area, the floating camera button and its menu. Content (cards, lists, charts) sits on solid grouped surfaces.
- Prefer system components: `TabView`, `List` + `swipeActions`, `Stepper`, `Picker(.segmented)`, `Menu`, `sheet`, `Charts`. Build custom only for: calorie ring, ruler, plate, macro card, toast.
- Haptics with `.sensoryFeedback`: save/apply → `.success`; ruler tick/segment → `.selection`; delete → `.warning`; plate cracks → `.impact` light→heavy.
- Motion: system springs; one focal animation at a time; respect `accessibilityReduceMotion` (fade instead) and `accessibilityReduceTransparency`.
- Accessibility on every screen: labels for icon-only buttons, `accessibilityValue` for the ring, chart descriptors, hit targets ≥ 44pt, works at Dynamic Type AX5 (use `ViewThatFits` / stack switching).
- Empty, loading, and error states are designed, never blank. Errors say what happened and what to do; no apologies.
- Voice: short, present tense, no exclamation marks. Irony about situations, never about bodies or weight.
