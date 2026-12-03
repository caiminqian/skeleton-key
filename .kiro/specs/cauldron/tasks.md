# Tasks: Cauldron (App B)

> `[x]` means the code exists and its listed check was run in this skeleton
> preparation. It does **not** mean gate A5 (Kiro spec walkthrough) passed.

- [x] **T1 — SQLite connection, schema, meta table, and seed.**
      Files: `src/lib/db.ts`. Verify: delete `data/dev.sqlite`, reload `/`, see totals.
- [x] **T2 — CSV parse and row validation on top of the shared parser.**
      Files: `src/lib/csv-import.ts`. Verify: `npm test`.
- [x] **T3 — Atomic replace + category aggregation.**
      Files: `src/lib/sales.ts`. Verify: import a CSV and compare totals.
- [x] **T4 — Bearer-token auth with mandatory production token.**
      Files: `src/lib/auth.ts`. Verify: 401 without token, 200 with token.
- [x] **T5 — Import route with 400/401/413/500 handling.**
      Files: `src/app/api/import/route.ts`. Verify: curl cases in `BUILD-REPORT.md`.
- [x] **T6 — Public dashboard with one aggregation and one chart.**
      Files: `src/app/page.tsx`, `src/components/revenue-chart.tsx`.
      Verify: chart bars and table agree.
- [x] **T7 — Admin page with file picker, paste area, and errors.**
      Files: `src/app/admin/page.tsx`. Verify: browser import of sample CSV.
- [x] **T8 — Unit tests for CSV and money conversion.**
      Files: `src/lib/csv-import.test.ts`. Verify: `npm test`.
- [x] **T9 — README with standalone start command and token instructions.**
      Files: `README.md`. Verify: copy the block into a shell from repo root.
- [ ] **T10 — Record Kiro spec → design → tasks → code evidence.**
      Files: `docs/kiro/`. Blocker: Kiro availability not yet verified by the user.
- [ ] **T11 — Decide and document a real submission-time admin token.**
      Owner: user. Do not commit it; put it in the Devpost form, not the repo.

## Definition of done

- [x] Every requirement has an acceptance criterion mapped to a test or command.
- [x] `bash scripts/verify.sh` covers lint + typecheck + unit.
- [x] App starts alone from its own directory.
- [ ] Hosted URL and cold-start measurement (Day 3, not this skeleton).
