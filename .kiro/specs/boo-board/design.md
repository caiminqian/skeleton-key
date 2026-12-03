# Design: Boo Board (App A)

## Context

- App: `apps/boo-board` (Next.js App Router, Node 20, one SQLite file).
- Shared code: `packages/scaffold/src/rate-limit.ts`.
- New/changed files: `src/lib/db.ts`, `src/lib/posts.ts`, `src/lib/validation.ts`,
  `src/app/api/posts/route.ts`, `src/components/board.tsx`.

## Data model

```sql
CREATE TABLE posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  author     TEXT NOT NULL,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden')),
  created_at TEXT NOT NULL,          -- ISO 8601 UTC
  client_key TEXT                    -- rate-limit key used at write time
);
CREATE INDEX idx_posts_visible_created ON posts (status, created_at DESC);
```

- Path: `DATABASE_PATH` or `apps/boo-board/data/dev.sqlite`; directory created
  recursively; WAL mode; one connection cached on `globalThis` for dev reloads.
- Seed: when `COUNT(*) = 0`, insert 8 posts with timestamps relative to `now`.
  Seeding is intentionally idempotent-per-empty-database, not a migration.

## Interfaces

| Interface | Input | Output | Errors |
|---|---|---|---|
| `GET /api/posts` | none | `{ posts: Post[], serverTime }` | 500 |
| `POST /api/posts` | `{ author?: string, body: string }` | `201 { post }` | 400, 413, 429, 500 |
| `GET /api/healthz` | none | `{ ok, app, time }` | — |

`Post = { id, author, body, createdAt }` — `status` and `clientKey` are not
exposed.

Client key: first `x-forwarded-for` entry, else `x-real-ip`, else `local`.
Rate limit: 5 accepted posts / 60,000 ms fixed window, checked before JSON
parsing so malformed floods are also bounded.

## Decisions

| Decision | Alternative | Why |
|---|---|---|
| 5 s polling | SSE / websockets | Survives free-tier sleep, no long-lived connection, one interval |
| Process-local limiter | SQLite-backed limiter | Single container; injected-clock PBT covers the logic |
| Client renders after mount | Server-rendered initial list | Keeps the page static and the build independent of the DB |
| Code-point length | UTF-16 `.length` | A 280-emoji message is 280 characters to a user |

## Invariants

1. **Quota:** for any client key, no fixed window accepts more than 5 requests.
   This is the repository's single property-based test.
2. **Visibility:** `GET` never returns a row whose `status != 'visible'`.
3. **Validation before write:** a rejected request never inserts a row.

## Failure modes

- Invalid JSON → 400, no insert.
- Blank/over-long body → 400, no insert.
- Quota exhausted → 429 + `Retry-After`, no insert.
- DB error → 500; the client keeps the previous list and shows a retry banner.
- Poll failure → error banner; the interval continues.

## Test plan

| Level | Case | Command |
|---|---|---|
| Unit | Validation boundaries | `npm --prefix apps/boo-board test` |
| Property | Quota invariant | `npm --prefix packages/scaffold test` |
| E2E | Post visible without reload | `npm --prefix apps/boo-board run test:e2e` |
| Manual | Health + 429 + seed | curl commands recorded in `BUILD-REPORT.md` |
