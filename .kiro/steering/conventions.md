---
inclusion: always
---

# Engineering conventions

## Naming

- Files: `kebab-case.ts` / `kebab-case.tsx`; React components export PascalCase.
- Database columns: `snake_case`; API JSON: `camelCase`.
- Environment variables: `SCREAMING_SNAKE_CASE`, documented in `.env.example`.
- Booleans read as assertions: `isAuthorized`, `allowed`, not `check`.

## TypeScript

- `strict: true` everywhere. No `any` in application code; use `unknown` at the
  boundary and narrow it.
- `noUncheckedIndexedAccess` is on. Handle the `undefined` case instead of using
  non-null assertions.
- API payloads are validated at runtime; a TypeScript type is not validation.
- Prefer small pure functions for anything a test needs to control.

## Error handling

- Route handlers return JSON: `{ error: string }` with a correct status code.
- Never leak stack traces, SQL, tokens, or file paths to the client.
- Parse failures are 400; auth failures are 401; oversized bodies are 413;
  rate limits are 429 with `Retry-After`; unexpected failures are 500.
- A Cauldron import is one transaction. Validation happens before any write.
- Do not swallow errors: log server-side, return a safe message client-side.

## Testing

- The repository has exactly **one** property-based test: the rate-limiter
  invariant in `packages/scaffold/tests/rate-limit.pbt.test.ts`. It injects the
  clock, never sleeps, and checks every accepted request against the quota.
- Unit tests cover pure functions (validation, CSV parsing, money conversion).
- The repository has exactly **one** Playwright end-to-end case (Boo Board post
  visible without reload). It is the Playwright MCP evidence.
- Tests must be deterministic and runnable offline after `npm ci`.
- Do not add a test that depends on a public URL or a hosted service.

## Database

- All access is server-side. Use prepared statements; never concatenate SQL.
- Money is stored as integer cents. Dates are ISO strings (`YYYY-MM-DD` for
  business dates, full ISO timestamp for events).
- Seed only when the table is empty; a restart must never produce a blank demo.
- Use WAL mode and one connection per process.

## Documentation and language

- README, `.kiro/steering`, specs, and evidence notes are in English.
- Commands in READMEs must be copy-pasteable and no longer than three lines for
  starting an app.
- Mark unverified claims as `PENDING` or `not tested`. Never write "green",
  "deployed", or "verified" without a command and output to back it.
