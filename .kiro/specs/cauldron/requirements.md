# Requirements: Cauldron (App B)

> Authored for this skeleton. The Kiro-generated spec → design → tasks → code
> walkthrough is gate A5 and remains **pending**; it is not claimed here.

## Purpose

A dashboard operator receives a CSV export from a small shop and needs one
readable answer: how much revenue came from each category? The public can read
the result; only someone holding the admin token can replace the dataset. The
app must feel like the opposite of Boo Board: batch writes, read-heavy pages, no
social surface.

## User stories

- As a visitor, I want a clear revenue-by-category view so that I understand the
  shop at a glance.
- As an operator, I want to paste or upload a CSV behind a token so that random
  visitors cannot rewrite the data.
- As a reviewer, I want import failures to leave the old data intact so that a
  typo does not destroy the demo.

## Functional requirements

- **R1.** WHEN a valid CSV is imported with a valid Bearer token, THE SYSTEM
  SHALL replace the entire dataset in one transaction and return the imported
  row count plus the new summary.
- **R2.** WHEN the Authorization header is missing or the token is wrong, THE
  SYSTEM SHALL return HTTP 401 and SHALL NOT modify data.
- **R3.** WHEN the CSV has missing headers, an invalid date, a negative or
  non-integer `units` value, malformed revenue, ragged rows, or more than 5,000
  rows, THE SYSTEM SHALL return HTTP 400 with a row-specific message and SHALL
  NOT modify data.
- **R4.** THE SYSTEM SHALL accept the header
  `date,category,product,units,revenue` case-insensitively and ignore extra
  columns.
- **R5.** WHEN the public dashboard is requested, THE SYSTEM SHALL aggregate
  revenue, orders, and units by category in one SQL `GROUP BY` query per read
  and display one chart plus a detail table.
- **R6.** WHEN the database is empty at startup/first request, THE SYSTEM SHALL
  insert a seeded demo dataset of at least 20 rows.
- **R7.** THE SYSTEM SHALL store money as integer cents and never as a float.
- **R8.** WHERE `NODE_ENV=production`, THE SYSTEM SHALL require an explicit
  `CAULDRON_ADMIN_TOKEN` and SHALL NOT use a fallback token.
- **R9.** WHEN `GET /api/healthz` is called, THE SYSTEM SHALL return
  `{ ok: true, app: "cauldron" }`.
- **R10.** THE SYSTEM SHALL start with `npm install && npm run dev` from
  `apps/cauldron` alone, without building or installing Boo Board.

## Acceptance criteria

| ID | Requirement | Criterion |
|---|---|---|
| AC-1 | R1 | Importing 3 rows returns `imported: 3`; dashboard totals match the CSV. |
| AC-2 | R2 | `curl` without a token returns 401; row count before/after is identical. |
| AC-3 | R3 | A file with `units=-1` returns 400 naming the row; previous data remains readable. |
| AC-4 | R4 | Header `DATE,Category,...` imports successfully. |
| AC-5 | R5 | Category rows are ordered by revenue descending and sum to the headline total. |
| AC-6 | R6 | Delete `data/dev.sqlite`, reload `/`, see seeded totals. |
| AC-7 | R7 | `1.5` dollars becomes `150` cents in the database. |
| AC-8 | R9 | `curl -i localhost:3001/api/healthz` returns 200 and `"app":"cauldron"`. |
| AC-9 | R10 | In a clean clone, only `apps/cauldron` is installed; `npm run dev` answers 200. |

## Non-goals

Accounts, multiple datasets, incremental append, undo, import history, scheduled
imports, object storage, charts with a third-party chart library, a cache layer,
and per-row editing.

## Open questions

- Should the import support a dry-run preview? PENDING; it doubles the UI without
  proving the scaffold.
- Should reads be cached? No for this skeleton; the plan explicitly rejects a
  cache layer.
