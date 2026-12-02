---
paths:
  - "backend/**"
---

# Backend rules (Vercel functions, Node 20+)

- No npm dependencies. Plain ESM, `fetch`, `node --test`.
- `/api/*` (v1) stays backward compatible for the frozen PWA. New work goes to `/api/v2/*`.
- `backend/schema/*.json` (JSON Schema + `examples/`) is the contract. Change schema first, then server, then app; update examples.
- Normalize every model response (`normalizeMeal`, `normalizeBody`): clamp numbers, trim strings, reject bad shapes. Keep limits in one place.
- Errors: `{ error, code }` with a human message; correct HTTP status.
- Never log request images, texts, keys, or the passcode. Log model name, status, and duration only.
- Model chain is configured by `GEMINI_MODEL`; never hard-code a single model.
- `backend/.vercel/` and `.env*` are never read, printed, or committed.
- Deploy (`npx vercel --prod`) only when the user explicitly asks.
