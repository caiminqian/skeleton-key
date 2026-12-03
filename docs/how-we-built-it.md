# How we built it: one scaffold, two apps

Skeleton Key's claim is not that it contains two demos. It is that **one small
base produced two apps with different shapes without either app depending on the
other**. This document is the evidence trail a reviewer can follow.

## The split

| Concern | Boo Board | Cauldron |
|---|---|---|
| Traffic shape | Many small writes, many reads | One batch write, many reads |
| User identity | None; optional display name | None for readers; bearer token for the importer |
| Freshness | 5-second polling from the browser | Server render on every request |
| Primary proof | A new post appears without reload | An imported CSV changes the aggregate |
| Abuse control | Fixed-window rate limit | Token check + input limits |
| Data volume | 50 newest posts per response | 5,000 rows per import, all rows aggregated |
| UI | Client component with an interval | Server component with one chart and a table |
| Seed trigger | Empty `posts` table | Empty `sales` table |

Both apps use the same Next.js App Router, Node 20 runtime, SQLite file, Tailwind
setup, TypeScript strict settings, Vitest, and CI shape.

## What is actually shared

`packages/scaffold` is intentionally boring:

- `rate-limit.ts` — fixed-window limiter with an injected clock and a pluggable
  store. Boo Board uses it with `Date.now`; the PBT uses a fake clock.
- `csv.ts` — RFC 4180-style parser. Cauldron validates the parsed rows on top.
- `admin-token.ts` — bearer extraction and constant-time comparison.

It has **no** dependency on `better-sqlite3`, Next.js, React, or either app. That
is a deliberate constraint: a `file:` dependency is installed as a symlink, so if
the scaffold imported a native module from outside the app's directory, a clean
clone that installed only one app would fail at runtime. Keeping the scaffold
dependency-free makes the "install one app" promise real.

## What is deliberately duplicated

- SQLite connection + WAL setup (`src/lib/db.ts` in each app).
- Schema and seed rows.
- Tailwind entry CSS and layout.
- ESLint flat config.

Copying twelve lines of database setup is cheaper than building a shared ORM and
then explaining why the two apps are still "independent". The duplication is
visible and small; the coupling would be invisible and permanent.

## Independence guarantees

1. Each app has its own `package.json` and `package-lock.json`.
2. Each app starts with `npm install && npm run dev` inside its own directory.
3. Neither app imports across `apps/`.
4. The scaffold is referenced as `file:../../packages/scaffold`, never as a
   workspace root package.
5. `scripts/check-repo-guard.sh` fails if either app loses its README or scaffold
   dependency, or if `.kiro` becomes ignored.
6. CI installs each app in its own job, from its own lockfile.

## The single property-based test

The rate limiter is the one place where example-based tests are weak: the bug
appears at window boundaries and under interleavings. The PBT generates arbitrary
request sequences (three clients, random gaps, random start offset), advances an
injected clock, and asserts that no client/window pair accepts more than the
quota. It runs in milliseconds and never sleeps.

Why only one: the plan explicitly limits the repository to one PBT and one MCP
case so the demo proves depth without turning into a test-framework tour.

## The single end-to-end case

`apps/boo-board/e2e/boo-board.spec.ts` loads the board, confirms seeded content,
posts a unique message, and asserts it appears without `page.reload()`. The same
flow is what `.kiro/settings/mcp.json` exposes through Playwright MCP. The
automated test is the fallback when the MCP session is being recorded; both drive
the same UI.

## How Kiro fits in

- `.kiro/steering/` holds the decisions that would otherwise live in someone's
  head: scope limits, version pins, directory rules, and claim discipline.
- `.kiro/specs/` holds requirements → design → tasks for both apps, plus a
  reusable template with an acceptance-criteria writing pattern.
- `.kiro/hooks/` has a save hook (Prettier + three typechecks) and a
  task-completion hook (guard + lint + unit + PBT). A Git pre-commit hook and CI
  both re-check that `.kiro` is tracked and `LICENSE` exists.
- `.kiro/agents/reviewer.md` is a read-only reviewer. It is optional and does not
  block delivery.

**Not yet done:** Kiro was not available for verification while this skeleton was
prepared. There is no screenshot, no generated spec, and no hook execution record.
Gate A5 is pending, and the hooks' trigger schema must be confirmed against the
Kiro version the user actually installs.

## Verification status

| Claim | Status |
|---|---|
| Both apps install and start alone | Verified locally (see `BUILD-REPORT.md`) |
| Lint, typecheck, unit tests, PBT | Verified locally (see report) |
| Playwright e2e | Depends on browser download; see report |
| Docker image builds | **Not tested** (Docker absent in this environment) |
| Public URLs | **Not deployed** |
| Kiro spec/hook/MCP evidence | **Pending user verification** |
| CI green | **Not run** (no Git repository/remote yet) |

## What Day 1–3 adds

- Day 1: Boo Board full main flow polish, rate-limit copy, screenshots, Kiro
  spec walkthrough recorded.
- Day 2: Cauldron import UX, real submission-time token handling, more chart
  states, blog draft.
- Day 3: two hosted URLs, keep-alive workflow, cold-start measurement, README and
  docs final pass, reviewer-agent record, video raw material.
