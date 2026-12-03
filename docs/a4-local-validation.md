# A4 local validation record (updated 2026-11-21, static checks done)

Checklist A4 (PLAN-opencode-v2 §5.5): GitHub Actions green on `main` (lint + typecheck + unit tests).

**Status: ❌ not passed.** Actions have never run, and no repo exists. All four static checks are now closed (1 ✅, 2 ✅, 3 ✅, 4 ✅ as written but ❌ at runtime for Boo Board until its lockfile is committed). Static checks do not satisfy A4.

Per the brief, no GitHub repository was created, nothing was pushed, and no Actions ran. Nothing that needs the npm registry or Docker was run.

## Inputs

| File | How it arrived | Workspace copy | SHA-256 of the copy |
|---|---|---|---|
| `.github/workflows/ci.yml` | Pasted verbatim (2026-11-21) | `.github/workflows/ci.yml`, 102 lines | `9f15996b3ddd1089bebab6c1a39b2ec41906b16d8314741a8eb3a6a762c46e92` |
| `scripts/verify.sh` | Pasted verbatim | `scripts/verify.sh`, 24 lines | `58ab7bf2fb5b5f69ec96d2173a969395e68a72ceecb676bcbd5a958686ec549d` |
| `.nvmrc` | Pasted verbatim | `.nvmrc`, 1 line (`20.19.5`) | `783ac338e9d8b06757177a5bfa668eae116f3803c1473169698486f40fb25d19` |
| `packages/scaffold/package.json` | Pasted verbatim | 25 lines | `b6b9f75bf779204ff7dee03a11e8829e14d07bbbde26382b00f50153c2127f10` |
| `apps/boo-board/package.json` | Pasted verbatim | 39 lines | `ae40283aaaa2873284193f2964ff6ea35e7e7bf4b1fff456dc1dd7c74dc7155a` |
| `apps/cauldron/package.json` | Pasted verbatim | 37 lines | `6398b777007b6d15579f074937db70455d11641705fa0ba8cc47c334f4cd5887` |
| Lockfiles, source code, Playwright config | **Not received** | — | — |

What I ran (none of it touches the network):
- I parsed `ci.yml` with Ruby's YAML `safe_load`. It parses cleanly and has 5 jobs: `repo-guard`, `scaffold`, `boo-board`, `cauldron`, `e2e`.
- I ran `bash -n scripts/verify.sh`, a syntax check only, and it passed.
- A script read each job's `working-directory`, opened the `package.json` in that directory, and looked up every `npm run <x>` / `npm test` step in its `scripts`. It also compared `.nvmrc` with each `engines.node`. The results are in checks 1 and 3.

## Static checks 1–4

| # | Check | Result | Detail |
|---|---|---|---|
| 1 | Every job pins Node 20 | ✅ consistent | All four Node jobs (`scaffold`, `boo-board`, `cauldron`, `e2e`) use `actions/setup-node@v4` with `node-version-file: .nvmrc`. `repo-guard` has no Node step and needs none, since it only runs bash. `.nvmrc` contains `20.19.5`. Both apps declare `engines.node: ">=20.9 <21"`, and 20.19.5 is inside that range. Scaffold has no `engines` field, which is not a conflict: CI pins it through `.nvmrc` like the others. `@types/node` is `20.19.43` in all three packages, which also matches Node 20. `node-version-file` under `with:` is resolved from the repo root, and `defaults.run.working-directory` does not apply to it, so every job reads the same root `.nvmrc`. |
| 2 | Each app job uses its own `working-directory` and runs `npm ci` there | ✅ | `scaffold` runs in `packages/scaffold`, `boo-board` in `apps/boo-board`, `cauldron` in `apps/cauldron`, and `e2e` in `apps/boo-board`. Each starts with `npm ci --no-audit --no-fund`, and none runs npm at the repo root, which matches "no root package.json". |
| 3 | Step commands match the app scripts | ✅ every CI step resolves to a script | Per job, checked against the `package.json` in that job's `working-directory` (table below). No job calls a script that is missing, and no job skips a script it should run. Script names existing does not mean the scripts succeed: `test:e2e` has never been run (BUILD-REPORT §6.2), and `playwright test` also needs a Playwright config file that I have not seen. |
| 4 | `cache-dependency-path` points at each job's own lockfile | ✅ as written, ❌ at runtime for Boo Board | The paths are `packages/scaffold/package-lock.json`, `apps/boo-board/package-lock.json` (used by both `boo-board` and `e2e`) and `apps/cauldron/package-lock.json`. However, `apps/boo-board/package-lock.json` does not exist yet (BUILD-REPORT §6.1). I expect `setup-node` to error when the lockfile path doesn't resolve with `cache: npm`, so the `boo-board` job would fail before `npm ci`. `e2e` has `needs: [boo-board]` and would then be skipped. Confirm on the first run. |

### Check 3, per job

| Job | Directory | Scripts in that `package.json` | CI steps → script | Result |
|---|---|---|---|---|
| `scaffold` | `packages/scaffold` | `typecheck`, `test`, `test:watch` (no `lint`, `build`, `test:e2e`) | `npm run typecheck` → `tsc --noEmit`; `npm test` → `vitest run` | ✅ CI runs only typecheck + test, matching the scripts that exist |
| `boo-board` | `apps/boo-board` | `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e` | `npm run lint` → `eslint .`; `npm run typecheck` → `tsc --noEmit`; `npm test` → `vitest run`; `npm run build` → `next build --webpack` | ✅ |
| `cauldron` | `apps/cauldron` | `dev`, `build`, `start`, `lint`, `typecheck`, `test` (no `test:e2e`) | same four as Boo Board, same commands | ✅ CI does not call `test:e2e` for Cauldron |
| `e2e` | `apps/boo-board` | as Boo Board | `npm run test:e2e` → `playwright test` (`@playwright/test` 1.65.1 is in devDependencies) | ✅ name resolves; never run |

## Other findings

| # | Finding | Effect |
|---|---|---|
| O1 | **`scripts/verify.sh` is not the healthz checker PLAN §2.4.1 describes.** Its own header calls it a "Task-completion hook". It runs the repo guard, scaffold typecheck + tests, then lint + typecheck + unit tests for each app, and prints `verify: OK`. It makes no HTTP requests and does not touch `/boo-board/healthz`, `/cauldron/healthz` or `/api/healthz`. | The A3 acceptance script in PLAN §2.4.1 / §5.5 / §6.1 does not exist yet. Details are in `docs/hosting/hosting-report.md` §2. **Not changed.** |
| O2 | `verify.sh` overlaps with CI but does not run `npm run build`, which CI does for both apps. | A green `verify.sh` does not predict a green CI build step. |
| O3 | `verify.sh`'s header says to run `npm install` first. PLAN P0-6 standardises on `npm ci`, and CI uses `npm ci`. | Wording mismatch with the plan. **Not changed.** |
| O4 | CI does not build the Docker image. | A3 gets no CI coverage. |
| O5 | The app jobs run `npm ci` only in the app directory, so `packages/scaffold`'s own dependencies are not installed there. | Lower risk than first assessed. Scaffold's `package.json` declares no `dependencies` at all ("dependency-free"), only devDependencies (`@types/node`, `fast-check`, `typescript`, `vitest`). Its source therefore needs no third-party runtime package. The apps have the same `@types/node` and `typescript` versions for type-checking scaffold source. The remaining risk: if any scaffold file the apps compile imports `fast-check` or `vitest` (test files), the app's `tsc` fails. That can only be checked with the source. |
| O6 | The Dockerfile uses the floating tag `node:20-bookworm-slim`, while `.nvmrc` pins `20.19.5`. | Both are Node 20 and inside `engines` (`>=20.9 <21`), so this does not break anything. The container may run a newer 20.x than CI. For A3, not A4. |

## Pending (needs user approval or another machine)

1. Restore and commit `apps/boo-board/package-lock.json` (A1 report §3, step 1). This needs registry access, which this sandbox does not have.
2. ~~Send `.nvmrc` and the three `package.json` files~~ Done 2026-11-21; checks 1 and 3 closed.
3. After you approve, create the public repo (continuous commits, no squash, PLAN §6.1), push, and record the run URL. All 5 jobs green on `main` is the A4 evidence.
