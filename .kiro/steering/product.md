---
inclusion: always
---

# Product steering

## What this repository is

Skeleton Key is a spec-driven full-stack scaffold with two intentionally
different example apps in two independent directories. It exists to show that a
small, opinionated base can produce a write-heavy social surface (Boo Board) and
a batch/read-heavy dashboard (Cauldron) without turning into a framework.

## Who it is for

- Independent developers who want a small project that ships with tests and CI.
- People learning the Kiro spec workflow who need a working reference for
  steering, hooks, MCP, and property-based testing.
- The person on a team who owns the shared technical baseline.

## Product rules

1. Each app has **one** primary flow and **one** differentiating feature.
2. Boo Board: post, 5-second polling, rate limit, seed data. No login and no
   moderation UI. The moderation field exists only in the schema.
3. Cauldron: CSV import, one aggregation, one chart, token-protected admin. No
   cache layer.
4. Both apps must start alone after `npm install && npm run dev` in their own
   directory. Neither app may import from the other app's directory.
5. Demo data must be recreated automatically when the database is empty, because
   free-tier disks may not be durable.
6. One property-based test in the whole repository: the rate-limiter invariant.
   One MCP evidence case: Playwright, end to end. Do not add more.

## Non-goals

Accounts, sessions, OAuth, moderation UI, file uploads to object storage, SSE or
websockets, a second database, a cache layer, a background job runner,
Kubernetes, and multi-tenant authorization.

## Definition of done for a feature

The behavior is specified in `.kiro/specs/<feature>/requirements.md`, the design
explains the trade-off, every task has a verifiable command, and the guard/lint/
typecheck/test suite passes. "Looks done" is not a completion state.
