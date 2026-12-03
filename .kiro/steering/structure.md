---
inclusion: always
---

# Repository structure steering

```
skeleton-key/
├── apps/
│   ├── boo-board/        # App A: post + poll + rate limit, own package.json
│   └── cauldron/         # App B: CSV + aggregate + chart, own package.json
├── packages/
│   └── scaffold/         # shared, dependency-free server utilities
├── .kiro/                # steering, specs, hooks, agents, MCP config
├── .github/workflows/    # CI
├── Dockerfile            # one image per app, selected by --build-arg APP
├── docs/                 # how-we-built-it, evidence placeholders
├── scripts/              # repo guard, verify, format+typecheck
└── README.md
```

## Hard rules

1. **Two separate app folders are a competition requirement.** Do not merge the
   apps into one Next.js project with routes, and do not create a workspace
   package that makes one app the host of the other.
2. `apps/boo-board` and `apps/cauldron` each own their `package.json`,
   `package-lock.json`, `README.md`, `data/` directory, and `src/`.
3. Neither app may import from `apps/<the other app>` at any depth.
4. Shared server logic goes in `packages/scaffold/src`. It must not import
   `better-sqlite3`, Next.js, React, or either app.
5. Each app depends on the scaffold as `file:../../packages/scaffold` and lists
   it in `transpilePackages`.
6. Database schema, seed data, and UI stay inside each app. Do not add a shared
   ORM or a shared schema package.
7. `.kiro/` must never be gitignored. `scripts/check-repo-guard.sh` and CI fail
   if it is.
8. Specs live in `.kiro/specs/<app>/` for real work and `.kiro/specs/_template/`
   for the reusable shape. A spec is requirements → design → tasks, in that
   order.

## Where a change belongs

| Change | Location |
|---|---|
| Rate limiter, CSV parser, token compare | `packages/scaffold/src` |
| SQLite connection, schema, seed | `apps/<app>/src/lib/db.ts` |
| HTTP behavior | `apps/<app>/src/app/api/**/route.ts` |
| UI | `apps/<app>/src/app` and `src/components` |
| Property test | `packages/scaffold/tests/*.pbt.test.ts` (only one) |
| E2E evidence | `apps/boo-board/e2e/*.spec.ts` (only one) |
