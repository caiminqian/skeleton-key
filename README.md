# Skeleton Key

A spec-driven full-stack scaffold plus **two independent example apps**:
Boo Board (write-heavy message wall) and Cauldron (batch import + dashboard).
One runtime, one database, one property-based test, one Playwright MCP case.

> **Status: skeleton stage (2026-11-14).** The apps run locally; the two hosted
> URLs, Docker image verification, Kiro evidence capture, and the submission
> package are still pending. Read [BUILD-REPORT.md](BUILD-REPORT.md) before
> repeating any claim. No URL in this repository is a live deployment.

## The two apps

| | Boo Board | Cauldron |
|---|---|---|
| Directory | `apps/boo-board` | `apps/cauldron` |
| Shape | Write-heavy, user content, no login | Batch write, read-heavy, token admin |
| Primary flow | Post a message, see it without reload | Import a CSV, read the aggregate |
| Difference feature | 5-second polling + per-client rate limit | Token-protected import + revenue chart |
| Data | One SQLite file, auto-seeded | One SQLite file, auto-seeded |
| Default dev port | 3000 | 3001 |

Each app has its own `package.json`, lockfile, `README.md`, and `data/`
directory. Neither imports from the other. Both consume
`packages/scaffold` through `file:../../packages/scaffold`.

## Run either app alone

Boo Board:

```bash
cd apps/boo-board
npm install
npm run dev
```

Open <http://localhost:3000>.

Cauldron:

```bash
cd apps/cauldron
npm install
npm run dev
```

Open <http://localhost:3001> (admin: `/admin`). No other app needs to be
installed or built first. The full local commands, including checks, are in each
app README.

## Locked versions

Exact pins, no carets. Node 20 LTS is the only supported runtime.

| Component | Version | Note |
|---|---|---|
| Node.js | 20.19.5 (`.nvmrc`), `engines >=20.9 <21` | Sandbox verification ran on Node v24.22.1 (npm EBADENGINE warning only, all checks passed); Node 20.19.5 is exercised by CI via `.nvmrc` |
| Next.js | 16.4.6 | npm stable as observed 2026-11-14; re-check on submission day |
| React / React DOM | 19.3.1 | Next 16 peer range |
| TypeScript | 5.9.3 | `strict: true`, `noUncheckedIndexedAccess` |
| Tailwind CSS | 4.3.5 | `@tailwindcss/postcss` |
| better-sqlite3 | 12.4.1 | 13.x requires Node >=22, so 12.x is the Node 20 pin |
| Vitest | 4.1.12 | Unit and property tests |
| fast-check | 4.10.2 | The single rate-limiter PBT |
| Playwright | 1.65.1 | One e2e/MCP case |
| ESLint | 9.39.5 | Flat config, per app |

Deliberately absent: Hono, D1, Vercel, SSE/websockets, a second database, a cache
layer, and any auth provider.

## Repository layout

```
apps/boo-board/        App A, independently installable
apps/cauldron/         App B, independently installable
packages/scaffold/     shared rate limiter, CSV parser, bearer-token helpers
.kiro/                 steering, specs, hooks, reviewer agent, MCP config
.github/workflows/     CI: guard, scaffold tests, both apps, Playwright
docs/                  how-we-built-it + evidence placeholders
scripts/               repo guard, verify, format+typecheck
Dockerfile             one image per app via --build-arg APP
```

## How Kiro is used

The repository is structured so each Kiro capability has a file a reviewer can
open. **Kiro availability and the spec → design → tasks → code walkthrough are
not yet verified** (gate A5 and plan §9 item 1 are user todos).

| Capability | Where | Evidence status |
|---|---|---|
| Spec | `.kiro/specs/boo-board/`, `.kiro/specs/cauldron/`, `.kiro/specs/_template/` | Authored; Kiro walkthrough PENDING |
| Steering | `.kiro/steering/product.md`, `tech.md`, `structure.md`, `conventions.md` | Authored |
| Hooks | `.kiro/hooks/01-format-typecheck-on-save.json`, `02-verify-on-task-complete.json` + `.githooks/pre-commit` | Authored; trigger screenshots PENDING |
| MCP | `.kiro/settings/mcp.json` (Playwright MCP) + `apps/boo-board/e2e/boo-board.spec.ts` | Config authored; MCP run PENDING |
| PBT | `packages/scaffold/tests/rate-limit.pbt.test.ts` (injected clock, no sleeps) | Runs with Vitest |
| Custom agent | `.kiro/agents/reviewer.md` (read-only review, never edits) | Authored; optional |
| CLI | Not used in this skeleton | PENDING (Day 1–3) |

## Tests and CI

- Unit tests: scaffold CSV/token helpers, Boo Board validation, Cauldron CSV and
  money conversion.
- Exactly one property test: a fixed-window limiter never accepts more than the
  quota in any window, for any interleaved request sequence.
- Exactly one end-to-end test: post a message and see it without a reload.
- CI (`.github/workflows/ci.yml`) has five jobs: repo guard, scaffold, Boo Board,
  Cauldron, Playwright. **CI has not run yet** because this directory is not a
  Git repository and no remote exists.

## Docker

```bash
docker build --build-arg APP=boo-board -t skeleton-key-boo-board .
docker build --build-arg APP=cauldron  -t skeleton-key-cauldron .
```

One container per app, Node 20 slim, SQLite file under the app's `data/`.
**Docker was not available in the preparation environment**, so these builds are
unverified; see [BUILD-REPORT.md](BUILD-REPORT.md).

## Disclosure

Built new for Kiroween 2026 (no code from any previously submitted project). It
uses the open-source packages listed above; the scaffold itself is new. Kiroween
2026 is not affiliated with these libraries.
