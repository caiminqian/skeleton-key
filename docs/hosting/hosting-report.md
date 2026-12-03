# Hosting report (draft, updated 2026-11-21 after receiving Dockerfile and verify.sh)

Checklist A3 (PLAN-opencode-v2 §5.5): single-container deploy; public `/boo-board/healthz` and `/cauldron/healthz` both return HTTP 200; `scripts/verify.sh` passes.

**Status: ❌ not passed.** No image was built and nothing was deployed. The files that arrived also show that **the repo does not implement the A3 design in PLAN §2.4.1** (§2 below). These gaps are reported here, not fixed.

Per the brief, no hosting account was created, nothing was deployed, no card was added, and nothing was paid for. Nothing that needs the npm registry or Docker was run.

## 1. Inputs and how much to trust them

| File | Workspace copy | SHA-256 of the copy | Fidelity |
|---|---|---|---|
| `Dockerfile` | 41 lines | `1f8e52f849ddf876a19f8966742091d36fb3959ea67ce752904b40ec8c679a4f` | Lines 1–36 and 41 were pasted verbatim in 3 chunks. The blank lines joining the chunks are my choice. **⚠️ The HEALTHCHECK on lines 38–39 was described to me in words, because the backend rejected the exact line, and I reconstructed it.** It probes `http://localhost:3000/api/healthz` and exits 0/1. The original may differ in wording, for example `http.get` instead of `fetch`. This hash therefore cannot prove the copy matches the original. |
| `scripts/verify.sh` | 24 lines | `58ab7bf2fb5b5f69ec96d2173a969395e68a72ceecb676bcbd5a958686ec549d` | Pasted verbatim |
| `.github/workflows/ci.yml` | 102 lines | `9f15996b3ddd1089bebab6c1a39b2ec41906b16d8314741a8eb3a6a762c46e92` | Pasted verbatim |

## 2. Gaps between the repo and PLAN §2.4.1 (not fixed)

### Gap (a): `scripts/verify.sh` is not a healthz checker

- **PLAN says** (§2.4.1, §5.5 A3, §6.1): `scripts/verify.sh` sends `GET /boo-board/healthz` and `GET /cauldron/healthz`, expects 200 from both, and checks that seeded lists and charts are non-empty. It runs once against the local container and once against the public deploy.
- **The repo has** a "Task-completion hook". It runs the repo guard, scaffold typecheck + tests, then lint + typecheck + unit tests for each app. It makes no HTTP requests.
- **Effect:** the A3 acceptance script does not exist. A3 cannot pass as written until one is added, either as a new script or under a different name so the hook keeps its current job. Choosing the name and scope is a user decision.

### Gap (b): the Dockerfile builds one image per app, not one container for both

- **PLAN says** (§2.4.1): one image and one container, listening only on `$PORT`. A Node reverse proxy routes `/boo-board/*` → 3001 and `/cauldron/*` → 3002, each app sets `BASE_PATH`, and `start.sh` exits the container if any process dies.
- **The repo has** `ARG APP=boo-board` and per-app builds (`--build-arg APP=boo-board` / `APP=cauldron`). Each image runs one app with `npm run start` on port 3000. There is no proxy, no `start.sh` and no `basePath`.
- **Effect:** A3 as worded ("单容器部署成功；公网 /boo-board/healthz 与 /cauldron/healthz") cannot be met by this Dockerfile. One of these has to change, and it's your call:
  1. Implement the §2.4.1 layout (proxy, `start.sh`, `BASE_PATH`, one image).
  2. Amend the plan to two images / two services, each with its own URL.

  The free-tier limits in §5 below bear on this choice.

## 3. Health-URL check

| Source | Health URL it uses | Port |
|---|---|---|
| Apps (BUILD-REPORT §4.2, §4.3, tested with curl) | `GET /api/healthz` → `{"ok":true}` in each app | Boo Board dev 3000, Cauldron dev 3001 |
| `Dockerfile` HEALTHCHECK (reconstructed, see §1) | `http://localhost:3000/api/healthz` | 3000, hard-coded |
| `Dockerfile` `ENV PORT` / `EXPOSE` | — | 3000 for both images |
| `scripts/verify.sh` | none (no HTTP) | — |
| `ci.yml` | none | — |
| PLAN §2.4.1, §5.5 A3, §6.1 | `/boo-board/healthz`, `/cauldron/healthz` | one `$PORT` |

Findings:

1. **Nothing in the repo serves `/boo-board/healthz` or `/cauldron/healthz`.** With per-app images, each app's health URL is `https://<its-host>/api/healthz`. Under the PLAN's proxy plus `basePath` it would be `/boo-board/api/healthz`, not `/boo-board/healthz`, unless the proxy adds an alias. Under either layout, PLAN's paths need either an alias route or a wording change.
2. **The HEALTHCHECK hard-codes port 3000.** `next start` listens on `$PORT` if the platform overrides it, and some platforms set their own value, so the in-container check would then probe the wrong port. Whether Render or Koyeb override `PORT` for Docker services, and whether they use Docker's HEALTHCHECK at all, is unverified. If they do, build the probe URL from `process.env.PORT`.
3. Port collision from the earlier draft no longer applies: each image runs one app on 3000.

## 4. Other Dockerfile observations (static read; not built)

| # | Observation | Effect |
|---|---|---|
| D1 | Both stages use `node:20-bookworm-slim`. | Meets the PLAN §2.4.1 rule that build and run stages share the same Node 20 image family. |
| D2 | The `slim` image has no python, make or g++. | If better-sqlite3 12.4.1 has no prebuilt binary for this Node 20 / glibc combination, `npm ci` fails in the build stage. To verify on the first build. |
| D3 | The image copies the whole app directory with `node_modules`. It does not use Next's `standalone` output. | PLAN's `outputFileTracingIncludes` countermeasure only matters for standalone output, so it is not needed here. `serverExternalPackages` still depends on `next.config`, which I haven't seen. Images will be larger than a standalone build. |
| D4 | The app's `node_modules/@skeleton-key/scaffold` is a symlink to `../../packages/scaffold`, and the repo layout is preserved under `/repo`. | The symlink resolves in the runner, but scaffold's own dependencies are not installed (A1 report F2). |
| D5 | `npm prune --omit=dev` runs after `npm run build`. | If the build used `--webpack` with TS source from scaffold, runtime needs only production deps. That is fine unless start-time code imports a devDependency. To verify. |
| D6 | No `CAULDRON_ADMIN_TOKEN` is set in the image. | That is correct, since it must not be baked in. It has to be set as a platform secret, otherwise admin import returns 401 (BUILD-REPORT §4.3). |
| D7 | `data/` is created at build time and owned by `node`. | Seeding happens at start, which matches "db file not in the repo; seed on start". |

## 5. Hosting candidates: what the per-app layout means

Platform facts come from search results on 2026-11-21. Re-check them on the platforms' own pages on the day.

| Fact | Source | Effect on two per-app services |
|---|---|---|
| Render Free spins down after 15 minutes without traffic | [Render blog](https://render.com/blog/free-tier) | Keep-alive pings must be under 15 minutes. |
| Render grants 750 free instance hours per month | [Stack Overflow answer](https://stackoverflow.com/questions/75340700/prevent-render-server-from-sleeping), not an official page | Two services kept awake all month need about 1,440 hours, which is roughly double the allowance. One service fits; two don't, if this figure holds. |
| Render Free: 512 MB RAM, 0.1 CPU | [Render article](https://render.com/articles/from-side-project-to-production-scaling-your-first-app) | Per-app images are easier to fit than the PLAN's two apps in one container. |
| Koyeb: one Free instance per user, web services only, Frankfurt only | [2023 changelog](https://community.koyeb.com/t/changelog-32-managed-postgres-in-private-early-access-and-new-free-instance-type/833), possibly outdated | Two per-app services cannot both run on Koyeb Free, if still true. |
| Koyeb Free sleeps when idle; reports say 60 min or 5 min | [community 1](https://community.koyeb.com/t/chainlit-python-flask-docker-app-not-responding-although-healthy/3480), [community 2](https://community.koyeb.com/t/issue-with-me-deployment/3343) | Measure it. |

If these hold, the per-app Dockerfile fits the free tiers worse than the single container in PLAN §2.4.1. The trade-off is the reverse for memory, where one app per 512 MB instance is easier. That is the input for the gap (b) decision.

## 6. Procedures (not executed)

Local, on a machine with Docker:

```bash
docker build --build-arg APP=boo-board -t skeleton-key-boo-board .
docker build --build-arg APP=cauldron  -t skeleton-key-cauldron .
docker run --rm -p 3000:3000 --name sk-bb skeleton-key-boo-board
curl -s -o /dev/null -w "%{http_code}\n" localhost:3000/api/healthz          # 200
docker inspect --format '{{.State.Health.Status}}' sk-bb                    # healthy after start-period
docker stats --no-stream sk-bb                                              # memory
# repeat for cauldron with -e CAULDRON_ADMIN_TOKEN=<test value>
```

Render Free and Koyeb Free (user signs up; record whether a card is requested):
1. Hello-world first: a one-file Node server on `$PORT`. Record build time and the first-request time after idle.
2. Then one service per app image. On Render use Runtime: Docker; on Koyeb use the Dockerfile builder. Set the build arg `APP`, set `CAULDRON_ADMIN_TOKEN` as a secret for Cauldron, and use `/api/healthz` as the health-check path.
3. Record both public `/api/healthz` status codes in §7.

## 7. Results (fill in when run)

| Platform | App | Hello-world first | Card asked | Cold start (s) | Idle-to-sleep | `/api/healthz` | Memory | Verdict |
|---|---|---|---|---|---|---|---|---|
| Local Docker | boo-board | n/a | n/a | | n/a | | | |
| Local Docker | cauldron | n/a | n/a | | n/a | | | |
| Render Free | | | | | | | | |
| Koyeb Free | | | | | | | | |
