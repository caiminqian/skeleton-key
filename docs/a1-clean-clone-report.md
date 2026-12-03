# A1 clean-clone report (draft, 2026-11-21)

Checklist A1 (PLAN-opencode-v2 §5.5): clean clone → enter only one app directory → `npm ci` → `npm run dev`; `apps/boo-board` and `apps/cauldron` each start on their own. The brief also asks for typecheck / lint / test / build per `.github/workflows/ci.yml`.

**Status: ❌ not passed. Not run.** No command in this report has been executed against the Skeleton Key source. Everything below is a plan and a failure-mode analysis.

## 1. Why it could not run here

| Blocker | Evidence | Clears when the source zip arrives? |
|---|---|---|
| Source not in this workspace | `/projects/sandbox` holds only the plan, the fix log, and this session's new files. The brief says `ci.yml`, `Dockerfile`, `verify.sh` and two `package.json` files were attached; none reached this session (filesystem search found none, and they are not in the chat). | Yes |
| No npm registry access | Sandbox network mode is `INTEGRATIONS_ONLY`. `curl https://registry.npmjs.org` → no connection (`000`); `npm view next@16.4.6` → `403`. The npm cache is empty. | **No.** `npm ci` and `npm install` both need the registry, so even with the zip this sandbox cannot install dependencies or regenerate Boo Board's `package-lock.json`. |

Consequence: the Boo Board `package-lock.json` was **not restored** and no lockfile file is delivered. A file written by hand without a real install would be fabricated, so I did not write one.

## 2. Where A1 can actually run

Any machine with Node 20 and registry access: the user's own machine, dao once its write fault clears, or a Kiro session with network mode `OPEN_INTERNET` / `COMMON_DEPENDENCIES` (the network mode is a sandbox setting, not something this session can change).

Use the npm that ships with Node 20 (npm 10.x), the same as CI (`.nvmrc` 20.19.5 per BUILD-REPORT §2.2). The Stage-1 build ran on Node v24.22.1, so its results do not prove Node 20 behaviour.

## 3. Procedure (run in this order, paste every output into §6)

```bash
# 0. Clean clone (or unzip into an empty directory). Do NOT copy node_modules.
node -v && npm -v                      # expect v20.x / 10.x
git status --short                     # expect clean
find . -name node_modules -prune -print   # expect nothing

# 1. Restore Boo Board's lockfile (the only step allowed to use npm install)
cd apps/boo-board
cat .npmrc                             # expect legacy-peer-deps=true (BUILD-REPORT §5.2)
npm install                            # writes package-lock.json
git diff --stat package.json           # expect no change to package.json
rm -rf node_modules                    # so step 2 tests npm ci from scratch
cd ../..

# 2. A1 proper, Boo Board (fresh shell, only this directory)
cd apps/boo-board
npm ci
npm run dev                            # expect "Ready"; then in another shell:
curl -s localhost:3000/api/healthz     # expect {"ok":true}
# stop dev server, then the CI steps (exact script names: take them from ci.yml)
npm run typecheck && npm run lint && npm test && npm run build
cd ../..

# 3. A1 proper, Cauldron (fresh clone again, or rm -rf every node_modules first)
cd apps/cauldron
npm ci
npm run dev
curl -s localhost:3001/api/healthz     # expect {"ok":true}
npm run typecheck && npm run lint && npm test && npm run build
```

Record for each command: exit code, last 10 lines of output, wall time.

A1 passes only if both apps reach a 200 health check from `npm run dev` after `npm ci` in a directory that never had `node_modules`, without first building or installing anything elsewhere (including `packages/scaffold`).

## 4. Failure modes to expect (from BUILD-REPORT and the plan)

| # | Risk | Why | What to look for | Fix |
|---|---|---|---|---|
| F1 | `npm run dev` fails with `Can't resolve '@skeleton-key/scaffold'` | BUILD-REPORT §5.1: Next.js 16.4.6's default Turbopack failed to resolve the symlinked `file:` package whose `exports` points at `.ts` source. The fix there changed only `build` to `next build --webpack`. If `dev` still runs plain `next dev`, it uses Turbopack too. BUILD-REPORT §4 tested `npm run start` after a build, not `npm run dev`. | Same error text on `npm run dev` | First try `next dev --webpack` in the `dev` script (same fix as build). If that fails, apply the three-way choice in §5. |
| F1 update (2026-11-21) | Risk confirmed by the scripts | `apps/boo-board/package.json` has `"dev": "next dev"` and `apps/cauldron/package.json` has `"dev": "next dev -p 3001"`. Both use plain `next dev` (Turbopack default), while both `build` scripts are `next build --webpack`. So the BUILD-REPORT §5.1 fix never reached `dev`. | — | Unchanged: try `next dev --webpack` (`next dev --webpack -p 3001` for Cauldron) first |
| F2 | Scaffold's own dependencies missing | `npm ci` in an app installs `file:../../packages/scaffold` as a symlink and does not install scaffold's own dependencies into `packages/scaffold/node_modules`. Any third-party import inside scaffold source is then resolved from scaffold's real path and fails. | `Cannot find module '<pkg>'` with a path under `packages/scaffold/src` | If scaffold has runtime dependencies, they must also be listed in each app's `package.json`, or apply §5. Check scaffold's `package.json` `dependencies` first. |
| F3 | `npm ci` refuses: lockfile out of sync | Boo Board's lockfile is regenerated in step 1; if `package.json` was edited after, or a different npm major generated it, `npm ci` stops. | `npm ci can only install packages when your package.json and package-lock.json are in sync` | Regenerate with Node 20's npm, commit both files together. |
| F4 | npm arborist crash `Cannot read properties of null (reading 'edgesOut')` | BUILD-REPORT §5.2: npm 10.9.4 crashes on plain `npm install` here; workaround `legacy-peer-deps=true` in a per-package `.npmrc`. Step 1 uses `npm install`, so it is exposed. | That error text in step 1 | Confirm `apps/boo-board/.npmrc` exists and is read (`npm config get legacy-peer-deps` inside the app → `true`). |
| F5 | better-sqlite3 native build | `npm ci` needs a prebuilt binary for the exact Node ABI; Node 20 vs the Stage-1 Node 24 differ. Without a matching prebuild, it compiles from source (python, make, g++). | `prebuild-install` warnings, then node-gyp errors | Install build tools, or use a Node 20 minor that has a prebuild for better-sqlite3 12.4.1. |
| F6 | Port clash in dev | Boo Board dev uses 3000 and Cauldron 3001 (BUILD-REPORT §3). The container plan uses internal ports 3001/3002 (PLAN §2.4.1). | Only relevant if both run at once | No change needed for A1. Note for A3: Cauldron dev 3001 equals Boo Board's container port 3001. |

## 5. `file:` dependency fallback: three-way choice

**Selected: ① inline copy.** It applies only if F1 or F2 still fails after the `--webpack` fix. The selection rule in PLAN §5.5 says ① is the default unless the user explicitly wants a shared scaffold package (③) or a distributable template (②), and the user has said neither.

What ① means in practice:

1. Copy only the scaffold modules each app imports (BUILD-REPORT §2.1 names rate limiter, CSV parser, admin-token helpers) into `apps/<app>/src/scaffold/`.
2. Replace `@skeleton-key/scaffold` imports with relative imports; remove the `file:` entry from both `package.json` files; regenerate both lockfiles.
3. Keep `packages/scaffold/` and its 9 tests as the reference template, and say so in the root README ("apps vendor a copy of the scaffold so each folder runs on its own").
4. Re-run §3 from a clean clone.

If the `--webpack` fix alone makes F1 pass and F2 does not occur, keep the `file:` dependency and record "fallback not needed".

## 6. Results (fill in when run)

| Step | App | Command | Exit | Output summary | Pass/Fail |
|---|---|---|---|---|---|
| 1 | boo-board | `npm install` (lockfile restore) | | | |
| 2 | boo-board | `npm ci` | | | |
| 2 | boo-board | `npm run dev` + healthz | | | |
| 2 | boo-board | typecheck / lint / test / build | | | |
| 3 | cauldron | `npm ci` | | | |
| 3 | cauldron | `npm run dev` + healthz | | | |
| 3 | cauldron | typecheck / lint / test / build | | | |

Fallback applied: (none / ①) — reason:
