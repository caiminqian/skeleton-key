---
inclusion: always
---

# Technology steering

## Locked stack (one runtime, one database)

| Layer | Choice | Version | Why |
|---|---|---|---|
| Runtime | Node.js LTS | 20.19.x (`>=20.9 <21`) | Matches Next 16's minimum and avoids a second runtime |
| Framework | Next.js App Router | 16.4.6 | One server process for pages and route handlers |
| Language | TypeScript | 5.9.3, `strict: true` | Correctness over speed of writing |
| Styling | Tailwind CSS | 4.3.5 | No design system dependency |
| Database | better-sqlite3 | 12.4.1 | One file, synchronous, trivial local start |
| Unit tests | Vitest | 4.1.12 | Fast, ESM-native |
| Property tests | fast-check | 4.10.2 | One invariant, injected clock |
| E2E | Playwright | 1.65.1 + Playwright MCP | Evidence for the MCP requirement |
| CI | GitHub Actions | — | Runs the same commands a human runs |

Version policy: exact pins in `package.json`, no carets. Next.js 16.4.6 is the
npm stable version observed on 2026-11-14; re-check it on submission day and
update the README in one place if it moves.

## Decisions and rejected alternatives

- **Next.js route handlers, not a second server framework.** Hono is rejected:
  it adds a runtime boundary without buying anything at this size.
- **SQLite through better-sqlite3, not a hosted database.** D1 and serverless
  databases are rejected: the deployment target is one container with one disk,
  and startup seeding covers non-durable free tiers.
- **5-second polling, not SSE or websockets.** Polling is one `setInterval` and
  survives sleeping free-tier instances; a long-lived connection does not.
- **Docker single container.** Vercel is rejected because the requirement is a
  self-contained image with a writable SQLite file.
- **`better-sqlite3@12`, not 13.** 13.x declares Node `>=22`; the project targets
  Node 20 LTS.

## Runtime constraints

- `better-sqlite3` must stay in `serverExternalPackages`; it is a native module.
- Only server route handlers and server components may open the database.
- `packages/scaffold` must remain dependency-free and may not expose a database
  connection. If it imported a native module from outside the app directory, a
  clean clone that installs only one app would break.
- Production Cauldron requires `CAULDRON_ADMIN_TOKEN`. There is no production
  fallback token.

## Known unverified items

Docker build success, hosted cold-start behavior, and Kiro feature availability
are **not** verified in this skeleton. See `BUILD-REPORT.md` before repeating any
claim about them.
