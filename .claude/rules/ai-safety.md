---
paths:
  - "backend/api/**"
  - "ios/Packages/HPAI/**"
  - "ios/Packages/HPCore/**"
  - "ios/Features/Body/**"
  - "eval/**"
---

# AI output & body-analysis safety

- Model output is untrusted data: decode against the schema, clamp, and validate in `HPCore` even if the server already did.
- Goal suggestions: reject kcal < 1500 (male) / < 1200 (female), deficit > 20% of maintenance, surplus > 15%, protein outside 1.4–2.2 g/kg. Enforced in code with tests, not only in the prompt.
- Body analysis: adults only (refuse if the person looks under 18); no appearance judgments; no diagnoses; body-fat only as a range ≥ 5 pp; suggest a specialist when appropriate. No generated or edited body images, ever.
- Body photos are never stored on the server and not on device unless the user enabled saving for comparison.
- Every prompt/model/data-source change that affects food estimates requires an eval run and a report in `eval/reports/` compared with the previous one.
