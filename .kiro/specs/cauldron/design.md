# Design: Cauldron (App B)

## Context

- App: `apps/cauldron` (Next.js App Router, Node 20, one SQLite file).
- Shared code: `packages/scaffold/src/csv.ts`, `packages/scaffold/src/admin-token.ts`.
- New/changed files: `src/lib/db.ts`, `src/lib/csv-import.ts`, `src/lib/sales.ts`,
  `src/lib/auth.ts`, `src/app/api/import/route.ts`, `src/app/page.tsx`,
  `src/app/admin/page.tsx`, `src/components/revenue-chart.tsx`.

## Data model

```sql
CREATE TABLE sales (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_on   TEXT NOT NULL,          -- YYYY-MM-DD
  category      TEXT NOT NULL,
  product       TEXT NOT NULL,
  units         INTEGER NOT NULL CHECK (units >= 0),
  revenue_cents INTEGER NOT NULL CHECK (revenue_cents >= 0),
  created_at    TEXT NOT NULL
);
CREATE INDEX idx_sales_category ON sales (category);

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- dataset_source = 'seed' | 'csv'
-- dataset_updated_at = ISO timestamp
```

`meta` exists so the UI can say whether the demo data is seeded or imported. It
is not a cache: every dashboard read runs the aggregation again.

## Interfaces

| Interface | Input | Output | Errors |
|---|---|---|---|
| `GET /` | none | HTML: totals, chart, table | 500 |
| `GET /admin` | none | HTML: token + CSV form | — |
| `POST /api/import` | `Authorization: Bearer <token>`, `{ csv: string }` | `{ ok, imported, summary }` | 400, 401, 413, 500 |
| `GET /api/healthz` | none | `{ ok, app, time }` | — |

CSV contract: `date,category,product,units,revenue`. `date` is a real calendar
date in `YYYY-MM-DD`; `units` is an integer 0..1e9; `revenue` matches
`^\$?\d{1,12}(\.\d{1,2})?$` and is converted to cents by string arithmetic.
Limits: 5,000 rows and 2 MB of UTF-8.

## Decisions

| Decision | Alternative | Why |
|---|---|---|
| Replace whole dataset | Append rows | One import = one coherent snapshot; no duplicate handling |
| SQL `GROUP BY` | Aggregate in JavaScript | One query, obvious semantics, no cache layer |
| CSS bar chart | Chart library | Zero dependency, accessible with a table fallback |
| Token in page memory | localStorage | Nothing sensitive persists in the browser |
| Integer cents | Float dollars | Exact totals and a testable converter |

## Invariants

1. A failed parse or failed transaction leaves the previous dataset unchanged.
2. Every stored `revenue_cents` is a non-negative safe integer.
3. A dashboard summary equals the sum of its category rows (same query shape).

## Failure modes

- Missing/invalid token → 401 before reading the body.
- Body over 2 MB → 413; CSV over 5,000 rows → 400.
- Parse/validation error → 400 with the row number; no write.
- Unexpected SQL error → transaction rolls back; 500; old data remains.
- Production without `CAULDRON_ADMIN_TOKEN` → import is unavailable (401).

## Test plan

| Level | Case | Command |
|---|---|---|
| Unit | CSV parsing, money conversion, error rows | `npm --prefix apps/cauldron test` |
| Manual | Token 401/200, aggregate totals after import | curl cases in `BUILD-REPORT.md` |
| Manual | Delete DB, reload, seeded dashboard | recorded in `BUILD-REPORT.md` |
