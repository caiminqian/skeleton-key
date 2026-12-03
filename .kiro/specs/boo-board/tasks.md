# Tasks: Boo Board (App A)

> `[x]` means the code exists and its listed check was run in this skeleton
> preparation. It does **not** mean gate A5 (Kiro spec walkthrough) passed.

- [x] **T1 — SQLite connection, schema, and empty-database seed.**
      Files: `src/lib/db.ts`. Verify: delete `data/dev.sqlite`, start app, see 8 posts.
- [x] **T2 — Input validation with code-point limits.** Files: `src/lib/validation.ts`.
      Verify: `npm test`.
- [x] **T3 — Visible-post query and insert.** Files: `src/lib/posts.ts`.
      Verify: `GET /api/posts` returns newest first.
- [x] **T4 — POST/GET route handlers with 400/413/429 paths.**
      Files: `src/app/api/posts/route.ts`. Verify: curl cases in `BUILD-REPORT.md`.
- [x] **T5 — 5-second polling UI and error/empty/loading states.**
      Files: `src/components/board.tsx`, `src/app/page.tsx`. Verify: manual reload-free post.
- [x] **T6 — Add the single rate-limiter PBT.**
      Files: `packages/scaffold/tests/rate-limit.pbt.test.ts`. Verify: `npm --prefix packages/scaffold test`.
- [x] **T7 — Unit tests for validation.** Files: `src/lib/validation.test.ts`.
      Verify: `npm test`.
- [x] **T8 — One Playwright MCP end-to-end case.**
      Files: `e2e/boo-board.spec.ts`, `playwright.config.ts`.
      Verify: `npm run test:e2e` (local browser install required; see report).
- [x] **T9 — README with a three-line standalone start command.**
      Files: `README.md`. Verify: copy the block into a shell from repo root.
- [ ] **T10 — Record Kiro spec → design → tasks → code evidence.**
      Files: `docs/kiro/`. Blocker: Kiro availability not yet verified by the user.

## Definition of done

- [x] Every requirement has an acceptance criterion mapped to a test or command.
- [x] `bash scripts/verify.sh` covers lint + typecheck + unit + PBT.
- [ ] E2E green in this environment (pending browser download result).
- [x] App starts alone from its own directory.
