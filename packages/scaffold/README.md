# @skeleton-key/scaffold

The reusable part of Skeleton Key. It is deliberately dependency-free and has
no imports from either app, so both `apps/boo-board` and `apps/cauldron` can
consume it independently.

What lives here:

| Module | Shared by | Why it is reusable |
|---|---|---|
| `rate-limit.ts` | Boo Board | Fixed-window limiter with an injected clock; the PBT invariant lives in `tests/rate-limit.pbt.test.ts` |
| `csv.ts` | Cauldron | RFC 4180-style parser with quoted fields, escaped quotes, CRLF, BOM |
| `admin-token.ts` | Cauldron | Bearer extraction + constant-time token comparison |

What deliberately does **not** live here: the SQLite connection, schema, seed
data, or UI. Those are app decisions, and keeping them out is what lets the
two apps stay independently installable.

The package exports TypeScript source (`./src/index.ts`). Next.js transpiles it
via `transpilePackages`, and Vitest imports it directly. There is no build step
before an app can start.

## Run its checks

```bash
cd packages/scaffold
npm install
npm run typecheck
npm test
```
