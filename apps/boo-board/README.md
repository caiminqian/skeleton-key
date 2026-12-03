# Boo Board (App A)

A public, no-login message wall: post a message, see it immediately, and let a
5-second poll keep every open tab fresh. Posts are stored in one SQLite file and
seeded automatically when the database is empty. The write endpoint allows 5
posts per minute per client.

## Run it alone

```bash
cd apps/boo-board
npm install
npm run dev
```

Open <http://localhost:3000>. No other app needs to be installed or built.

## What is implemented

- `POST /api/posts` — validate, rate-limit, insert, return the created post.
- `GET /api/posts` — newest 50 visible posts (`status = 'visible'` only; the
  moderation field exists in the schema but has no UI).
- `GET /api/healthz` — health check used by Playwright, Docker, and keep-alive.
- 5-second client polling, seeded demo posts, empty-state and error states.
- Rate limit: 5 accepted posts per 60 seconds per client key, process-local,
  fixed window. The shared limiter and its PBT live in `packages/scaffold`.

## Data

`data/dev.sqlite` is created on first request. Delete it to reseed. Override the
path with `DATABASE_PATH` (see `.env.example`). The `data/*.sqlite*` files are
gitignored on purpose.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium   # first time only
npm run test:e2e
```

The Playwright case is the MCP evidence case: it posts once and asserts the
message appears without a manual reload. `test:e2e` starts its own dev server
unless `PLAYWRIGHT_BASE_URL` is set.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `DATABASE_PATH` | `./data/dev.sqlite` | Single SQLite file |
| `PORT` | `3000` | `next start` respects `PORT` in containers |

Known skeleton-stage limits: the limiter is per process and resets on restart;
there is no login, moderation UI, websocket, SSE, or cache layer by design.
