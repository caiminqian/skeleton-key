# Checklist A summary (updated 2026-11-21, after ci.yml / Dockerfile / verify.sh arrived)

| Item | Status | Evidence | Blocked by | Next step |
|---|---|---|---|---|
| A1 clean clone → `npm ci` → `npm run dev`, both apps | ❌ not run | `docs/a1-clean-clone-report.md` (procedure, failure modes F1–F6, fallback ① selected) | Source not received; this sandbox has no npm registry access | Run A1 §3 on a machine with Node 20 and registry access; restore Boo Board `package-lock.json` there |
| A2 READMEs with ≤3-line start commands | ✅ (2026-11-20) | BUILD-REPORT §7 | — | — |
| A3 single container, both healthz 200 publicly | ❌ not run; **design gaps found** | `docs/hosting/hosting-report.md` §2–§5 | Gap (a): no healthz acceptance script exists; gap (b): Dockerfile is one image per app, not the single container in PLAN §2.4.1; no Docker here; hosting needs user approval | **User decision:** implement PLAN §2.4.1 as written, or amend the plan to two per-app services (free-tier hour/instance limits in hosting report §5) |
| A4 Actions green on `main` | ❌ not run; all 4 static checks closed | `docs/a4-local-validation.md`: 1 ✅ (`.nvmrc` 20.19.5, all 4 Node jobs use it, inside apps' `engines` `>=20.9 <21`); 2 ✅; 3 ✅ (every CI step resolves to a script in its job's `package.json`; scaffold, Boo Board and Cauldron per-job table); 4 ✅ as written, ❌ for Boo Board until its lockfile exists | No repo (needs approval); Boo Board lockfile missing (needs registry access) | Restore + commit Boo Board lockfile on a networked machine; approve repo creation; first run must turn all 5 jobs green |
| A5 Kiro spec → design → tasks → code, once | Chain executed once; you decide whether it counts | `docs/kiro/a5-chain-note.md`, 6 screenshots, test logs | Not blocked | Accept, or repeat in Kiro spec mode on the real Boo Board |

## Health-URL finding

Nothing in the repo serves `/boo-board/healthz` or `/cauldron/healthz`, the URLs PLAN §2.4.1 / §5.5 A3 / §6.1 test.

- The apps serve `/api/healthz` (BUILD-REPORT §4).
- The Dockerfile HEALTHCHECK probes `localhost:3000/api/healthz` with port 3000 hard-coded. This line was reconstructed from your description, not pasted (hosting report §1).
- `verify.sh` makes no HTTP requests at all.

Either the plan's URLs change to `/api/healthz` (per-app hosts) or `/boo-board/api/healthz` (proxy + `basePath`), or the proxy adds `/boo-board/healthz` aliases.

## Two plan-vs-repo gaps (reported, not fixed)

- **(a)** `scripts/verify.sh` is a task-completion hook (repo guard + lint + typecheck + unit tests), not the healthz checker PLAN §2.4.1 describes. The healthz acceptance script does not exist.
- **(b)** `Dockerfile` builds one image per app (`ARG APP=boo-board|cauldron`), not the single container with a reverse proxy in PLAN §2.4.1.

## Gate arithmetic

PLAN §5.5 allows the extension to 11/23 22:00 only if at most 2 items are open. A1, A3 and A4 are open, which is 3 even if A5 is accepted. A3 now also needs a design decision before it can be worked on.
