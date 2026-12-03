# Cauldron (App B)

A small CSV-to-dashboard app. Import a CSV once through a token-protected admin
page, then read one aggregation and one chart. This is the batch/read-heavy
half of Skeleton Key: no login for readers, no cache layer, one SQLite file.

## Run it alone

```bash
cd apps/cauldron
npm install
npm run dev
```

Open <http://localhost:3001>. No other app needs to be installed or built.

## Admin import

1. Start the app in development mode.
2. Open <http://localhost:3001/admin>.
3. Use the development token `dev-only-change-me` (or set
   `CAULDRON_ADMIN_TOKEN` and use that value).
4. Load the sample or paste a CSV with the header
   `date,category,product,units,revenue`, then click **Replace dataset**.

`date` must be `YYYY-MM-DD`; `units` a non-negative integer; `revenue` a
non-negative amount with at most two decimals (a leading `$` is accepted).
Limits: 5,000 rows / 2 MB. A failed parse leaves the previous dataset intact.

**Production:** `CAULDRON_ADMIN_TOKEN` is mandatory. Without it the import
endpoint returns 401 and admin access is closed. There is no real production
token in this repository; generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## What is implemented

- `GET /` — server-rendered totals, category table, and one revenue-by-category
  chart.
- `GET /admin` — client page: token, file picker, paste area, validation errors.
- `POST /api/import` — Bearer-token check, CSV parse/validation, one atomic
  delete-and-insert transaction.
- `GET /api/healthz` — health check.
- Seed data (28 rows) is inserted when the database is empty.

## Data

`data/dev.sqlite` is created on first request. Delete it to reseed. Override the
path with `DATABASE_PATH` (see `.env.example`).

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Known skeleton-stage limits: no multi-file upload, no undo, no scheduled import,
no cache layer. The import replaces the whole dataset by design.
