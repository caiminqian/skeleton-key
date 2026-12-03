# Design: <feature name>

> Fill this in after requirements are agreed. Reference requirement IDs; do not
> restate the requirements.

## Context

Which app, which directories, and which existing modules are involved. Name the
files that will change.

## Data model

Tables/columns, types, constraints, indexes, and seed behavior. State units
(cents, milliseconds, ISO dates). Call out anything that must survive a restart.

## Interfaces

For each route or component:

| Interface | Input | Output | Errors |
|---|---|---|---|
| `POST /api/example` | validated JSON | 201 + record | 400, 429, 500 |

## Decisions

| Decision | Alternative | Why this one |
|---|---|---|
| Fixed-window limiter | Token bucket | One small invariant is enough for the demo |

## Invariants

The properties that must hold for every input. Anything listed here needs a test.
For this repository, at most one may be a property-based test.

1. A key never exceeds `limit` accepted requests in one window.

## Failure modes

What happens on parse errors, database errors, concurrent writes, and token
mismatch. State the status code and whether any data changes.

## Test plan

| Level | Case | Command |
|---|---|---|
| Unit | Pure validation function | `npm test` |
| Property | Rate-limiter quota | `npm --prefix packages/scaffold test` |
| E2E | One happy path | `npm run test:e2e` |
