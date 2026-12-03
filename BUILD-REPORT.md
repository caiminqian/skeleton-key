# Skeleton Key — BUILD REPORT（骨架阶段）

> 结论先行：骨架代码已落盘，两个应用均在本会话内实测跑通过（见 §4），
> 但 Boo Board 的 `node_modules` 与 `package-lock.json` 目前缺失（见 §6），
> Playwright e2e 与 Docker 构建未跑，清单 A 仅 A2 通过（见 §7）。
> 本报告不裁决是否通过，裁决由主代理做。

## 1. 基本信息

- 骨架目录：`~/workspace/kiroween/skeleton-key/`
- 任务书：`~/workspace/kiroween/skeleton-key/BUILD_BRIEF.md`
- 依据：`~/workspace/kiroween/PLAN-opencode-v2.md`（v2，§2 / §5.5 清单 A / §6.1 / §9）
- 完成时间：2026-11-15 01:3x CST（核验与本报告）
- 执行方：opencode（经 `~/workspace/bin/opencode-free --standalone` 派发）
- **opencode 实际用的模型：未知。** 派发后 runtime 重启，opencode 后台会话
  `proc_40347f3f9939` 无确认终态；两份日志均为 0 字节：
  `~/workspace/kiroween/opencode-build-skeleton.log` 与
  `~/workspace/agents/4d46ea97-699b-4e06-b731-b2f4c8bbfcf1/exec-logs/proc_40347f3f9939.log`。
  骨架代码本身已落盘，本报告的全部实测结果均为协调员独立重测，非 opencode 自报。
- 文件数：105 个（不含 `node_modules/` 与 `.next/`；opencode 交付时 91 个，
  +14 为核验产物：`tsconfig.tsbuildinfo`、`data/dev.sqlite`、`package-lock.json`、
  `.vite` 缓存等）。

## 2. 做了什么

### 2.1 仓库结构（全部在位）

1. `apps/boo-board/` — 应用 A：实时留言墙（13 个文件，不含 node_modules/.next）
2. `apps/cauldron/` — 应用 B：数据看板（12 个文件，不含 node_modules/.next）
3. `packages/scaffold/` — 模板本体（限流器、CSV 解析、admin token 等共享逻辑 + 测试）
4. `.kiro/` — 4 个 steering（`product/tech/structure/conventions`）、spec 模板
   （`_template/requirements.md`、`design.md`、`tasks.md`）、boo-board 与 cauldron
   各自的 spec 三件套、2 个 hook、reviewer agent（`.kiro/agents/reviewer.md`）、
   Playwright MCP（`.kiro/settings/mcp.json`，`@playwright/mcp@0.0.85`）
5. `.github/workflows/ci.yml` — 5 个 job：repo-guard、scaffold、boo-board、
   cauldron、e2e（Playwright MCP 一条用例）
6. `LICENSE`（MIT）、根 `README.md`、根 `Dockerfile`、`.nvmrc`、
   `scripts/check-repo-guard.sh`、`docs/hosting/hosting-report.md`、
   `docs/kiro/README.md`

### 2.2 技术栈（已收敛，README 锁定版本号）

- Node 20 LTS（`.nvmrc`：`20.19.5`）；沙箱实测跑在 Node v24.22.1（仅 EBADENGINE 警告）
- Next.js 16.4.6（App Router）+ React 19.3.1 + TypeScript 5.9.3（strict）
- Tailwind + better-sqlite3 12.4.1（单文件 SQLite）
- 单一运行时、单一数据库、单容器部署
- 明确未引入：Hono、D1、Vercel、SSE、第二个数据库（代码 grep 已核，无命中）

### 2.3 两个应用的功能范围（各 1 个主流程 + 1 个差异功能）

- Boo Board：发帖 + 列表 5 秒轮询刷新；限流 5 条/分钟/客户端；种子数据 8 条。
  不做登录、不做审核 UI（审核只留后端字段）。
- Cauldron：CSV 导入（`date,category,product,units,revenue`，上限 5,000 行/2MB）
  + 一次性聚合 + 一张图表；token 保护的管理端；种子数据 28 行。不做缓存层。
- 全局只 1 条 PBT：限流器不变量（`packages/scaffold/tests/rate-limit.pbt.test.ts`）。
- 全局只 1 个 MCP 证据：Playwright e2e 一条用例
  （`apps/boo-board/e2e/boo-board.spec.ts`，帖子无需刷新即出现）——已写，未跑（见 §6）。

## 3. 每个应用怎么单独启动（逐条可复制）

干净 clone 后只进其中一个目录即可，不需要先装另一个应用。

Boo Board（端口 3000）：

```bash
cd apps/boo-board
npm install
npm run dev
```

打开 <http://localhost:3000>。

Cauldron（端口 3001）：

```bash
cd apps/cauldron
npm install
npm run dev
```

打开 <http://localhost:3001>。管理端在 `/admin`，开发 token 为
`dev-only-change-me`（生产模式须设 `CAULDRON_ADMIN_TOKEN`）。

两应用的 README 各自也印了同样的 3 行命令（清单 A2 的依据，见 §7）。

## 4. 本地实测结果（协调员独立重测）

说明：以下全部为本会话内实际跑出的结果；跑不了的写明未跑，不编造绿。

### 4.1 packages/scaffold

1. `npm run typecheck`：通过。
2. `npm test`（Vitest）：**9/9 通过**，含限流器 PBT 3 条。
3. 恢复后重装 deps 再测：仍 9/9 通过。

### 4.2 apps/boo-board（node_modules 尚存时实测；现状见 §6）

1. `npm run typecheck`：通过。
2. `npm run lint`：通过，1 个 warning（`db.ts` 未使用的 eslint-disable）。
3. `npm test`（Vitest）：**4/4 通过**。
4. `npm run build`：Turbopack 模式失败后改 `next build --webpack`，通过（见 §5 第 1 条）。
5. 生产服务实测（`npm run start` 后 curl）：
   - `GET /api/healthz` 返回 `{"ok":true}`。
   - 种子帖 8 条；POST 发帖返回 201；1 分钟内第 6 次 POST 返回 429
     （5 条/分钟限流正确）；GET 列表总数 13 条；首页 200。
   - `data/dev.sqlite` 已生成，SQLite 读写正常。

### 4.3 apps/cauldron

1. `npm run typecheck`：通过。
2. `npm run lint`：通过，同款 1 个 warning（`db.ts` 未使用的 eslint-disable）。
3. `npm test`（Vitest）：**5/5 通过**。
4. `npm run build`：通过。
5. 生产服务实测（`npm run start` 后 curl）：
   - `GET /api/healthz` 返回 `{"ok":true}`；首页 200；`/admin` 200。
   - 无 token 导入：401。生产模式下开发 token `dev-only-change-me` 导入：401
     （按 `auth.ts` 设计：生产模式必须设 `CAULDRON_ADMIN_TOKEN`）。
   - 设 `CAULDRON_ADMIN_TOKEN=test-token-123` 后导入：200，导入 2 行、15 件、$37.50；
     首页显示 37.50，与导入一致。

### 4.4 仓库与合规检查

1. `bash scripts/check-repo-guard.sh`：通过。
2. `.gitignore` 未忽略 `.kiro/`（Kiroween 硬性要求）。
3. 禁入技术 grep：代码中无 Hono、D1、Vercel、SSE。
4. CI 配置在位：`.github/workflows/ci.yml`（5 个 job，见 §2.1）。
   `npm ci --dry-run` RC=0（arborist bug 在 dry-run 下不触发）。
   GitHub Actions 本身未跑——无仓库（硬约束：不建 GitHub 仓库）。

## 5. 核验中修的 3 处（均在骨架目录内）

1. **Turbopack 构建失败 → 改用 webpack**：Next.js 16.4.6 默认 Turbopack 报
   `Module not found: Can't resolve '@skeleton-key/scaffold'`（symlink 的 `file:` 包，
   其 exports 指向 `.ts` 源码）；`next build --webpack` 通过。已把两应用
   `package.json` 的 `build` 改为 `next build --webpack`，随后两应用 `npm run build`
   均 RC=0。
2. **npm 10.9.4 arborist 崩溃 → 每包放 `.npmrc`**：普通 `npm install` 报
   `Cannot read properties of null (reading 'edgesOut')`，堆栈在 `#loadPeerSet`
   （vitest 对等依赖图触发的已知 bug）；`npm ci` 路径不受影响。workaround 为
   `--legacy-peer-deps`，已验证有效（Boo Board 232 包、Cauldron 229 包，均 EXIT=0）。
   教训：只放仓库根的 `.npmrc`（`legacy-peer-deps=true`）不生效（npm 不向上走到
   skeleton-key 根读它）；已改为每个包目录各放一份（`apps/boo-board/.npmrc`、
   `apps/cauldron/.npmrc`、`packages/scaffold/.npmrc`），另保留根目录一份。
   另：曾怀疑 `packages/scaffold/package-lock.json` 是触发点并移走，第二次重试仍报
   同一错，已证伪；该 lockfile 已恢复回原位（CI 的 scaffold 任务 `npm ci` 需要它）。
3. **README 版本行失实已纠正**：根 README 原写“Local verification used 20.19.5”，
   实际沙箱验证跑在 Node v24.22.1（仅 EBADENGINE 警告）；已改为注明沙箱用
   Node v24.22.1、Node 20.19.5 由 CI（`.nvmrc`）覆盖。

## 6. 未完成 / 未跑（实话实说）

1. **Boo Board 缺 `node_modules/` 与 `package-lock.json`（当前最要紧的缺口）。**
   核验员在验证 `.npmrc` 修复时把两者 `rm -rf` 删掉，随后数次重装均撞沙箱写故障
   （见 §9）未恢复。Boo Board 的源码、配置、测试、e2e 用例均完好；
   但在重装完成前，该应用无法再次启动、测试或构建，CI 的 boo-board 与 e2e 两个 job
   也会卡在 `npm ci`（缺 lockfile）。恢复方法：写故障窗口过去后，在
   `apps/boo-board/` 下跑一次普通 `npm install`（per-app `.npmrc` 已就位），
   再重跑 typecheck / lint / test / build 复验无回归。
   Cauldron 的 `node_modules` 完整（174 项），scaffold 的完整；两者不受影响。
2. **Playwright e2e 未跑。** Chromium 已装好
   （`~/.cache/ms-playwright/chromium-1255`，INSTALLATION_COMPLETE），但
   `npx playwright install chromium` 因 FFmpeg 下载失败报 EXIT=1；且 e2e 需要
   Boo Board 的 `node_modules` 先恢复（见上一条）。用例本身已写
   （`apps/boo-board/e2e/boo-board.spec.ts`）。
3. **Docker 构建未跑。** 沙箱无 `docker` 命令；`Dockerfile` 在位，需在有 Docker 的
   主机或 CI 上验（单容器部署、公网 URL 200 均属清单 A3，见 §7）。
4. **`npm ci` 实跑未做。** 只跑过 `npm ci --dry-run`（RC=0）；干净 clone 下的
   `npm ci → npm run dev` 全链路未跑通（清单 A1 的一部分，见 §7）。
5. **以下 5 件是留给用户的待办，opencode 未编造已验证**（方案 v2 §9）：
   Kiro 可用性验证、请假确认、免费托管实测、4,000 credits 申请、Devpost 草稿。
   `docs/hosting/hosting-report.md` 与 `docs/kiro/README.md` 均为诚实的占位文件，
   明确写着“未测 / 未验证”，不得当作已完成的证据引用。

## 7. 清单 A 逐条状态（方案 v2 §5.5；11/22 gate 用）

- **A1 — 干净 clone → npm ci → npm run dev；两应用各自能单独启动：未过。**
  两应用各自单独启动已实测通过（§4.2、§4.3），但干净 clone 下的 `npm ci` 全链路
  未跑通；且 Boo Board 当前缺 `node_modules` 与 `package-lock.json`（见 §6 第 1 条），
  现状下连 `npm ci` 的前置都不满足。待写故障恢复后重装复测。
- **A2 — 两应用各有 README，含可复制的单独启动命令（≤3 行）：通过。**
  `apps/boo-board/README.md` 与 `apps/cauldron/README.md` 各印了 3 行命令
  （`cd` / `npm install` / `npm run dev`），见 §3。
- **A3 — 单容器部署成功，公网 URL 返回 HTTP 200：未过。**
  沙箱无 Docker，未部署，无公网 URL；`docs/hosting/hosting-report.md` 为占位文件，
  托管实测是 11/22 的用户待办。
- **A4 — GitHub Actions 在 main 分支绿（lint + typecheck + 单测）：未过。**
  CI 配置在位（5 个 job），本地 lint + typecheck + 单测均通过；但无 GitHub 仓库
  （硬约束：不建仓库），Actions 不可能绿。另：Boo Board 缺 lockfile 会先卡住
  `npm ci`（见 §6 第 1 条）。
- **A5 — Kiro spec → design → tasks → 代码链路在最小页面跑通一次：未过。**
  Kiro 可用性验证是 11/15 的用户待办，未执行；`docs/kiro/README.md` 为占位文件，
  无截图、无 Kiro 运行记录。

## 8. 留到 12/01–12/03 的 Day 1–3 做

1. 恢复 Boo Board 的 `node_modules` + `package-lock.json`（§6 第 1 条），重跑
   typecheck / lint / test / build + e2e，确认无回归。
2. Docker 单容器构建与部署验证（A3），托管实测后把结果写进
   `docs/hosting/hosting-report.md`。
3. GitHub 建仓后看 CI 绿（A4）；Kiro 验证后补 A5 截图（`docs/kiro/`）。
4. Day 1（Boo Board）、Day 2（Cauldron + 发博客）、Day 3（部署双 URL、文档、录素材）
   的具体开发内容，按方案 v2 §2 / §6 执行；本骨架只做最小可跑，不含演示打磨。

## 9. 附：沙箱间歇性 EPERM 写故障记录（2026-11-15 00:21–01:3x CST）

现象：多次 `npm install` 在运行 13–27 秒后失败；`echo >> 日志` 报
`write error: Operation not permitted`；日志 0 字节；`node_modules` 未生成。
同期 `cp -r` 复制 465MB 的 `node_modules` 得到 14,503 个 0 字节文件（已删，
未留空壳）；连单个小文件 `cp` 也失败。

已排除：磁盘空间（`/home/hatch` 40G 可用、inode 充足）、用户权限（执行用户为 root，
目录属主 root）、后台/前台之分（前台同样失败）、npm 自身（`--unsafe-perm`、
换全新 cache 目录均同样失败；最后一次换 cache 的 run 在启动后 0.4 秒即死）。

决定性证据（strace）：

```text
copy_file_range(3, NULL, 4, NULL, 9223372035781033984, 0) = -1 EPERM
write(4, "hello\n", 6) = -1 EPERM (Operation not permitted)
```

即：**普通 `write()` 系统调用写普通文件时返回 EPERM**，且 `copy_file_range` 同样
EPERM；但写到 stderr（管道）的 write 正常。故障呈突发窗口状：同一分钟内
`echo`/`head`/`dd` 写小文件能成功，下一分钟就全失败；60 秒探针曾 30/30 成功，
100MB 大文件写也曾成功——不是持续性只读挂载，是间歇性故障。`npm` 的报错形态
随之而变：`FetchError: ... EPERM: operation not permitted, write`
（registry packument 写 cache 失败）、`prebuild-install` 与 node-gyp 的 EPERM、
以及 `npm install` 启动后即死（0.4 秒）。

对策：不与故障硬耗。本报告以小块写入 + 逐块校验的方式落盘；Boo Board 的重装
留待故障窗口过去后一次跑通（或换一台机器 / 新会话）；后续 `npm install` 若再报
EPERM，先用 `echo hi > /tmp/probe` 判断当前窗口，再决定重试还是等待。

---

*本报告由协调员写就，实测结果均为本会话内独立重测；opencode 的模型未知（§1），*
*未跑的项目已在 §6 写明未跑。裁决由主代理做。*

## 补记（2026-11-15 01:4x，与另一任务交叉印证）

同一时段，另一任务（ecos fill 哨兵）在 `~/workspace/goals/ecos-audit-fix-branch-merge/hidden_files/`
下撞到同一故障：exec 里 `cp`/`echo >`/`python`/`dd` 写既有文件报 EPERM，且 `cp`/`echo >`
是先截断后写失败——会把目标文件截成 0 字节（该任务即因此毁了 4 个记账文件，后用
muse.write 恢复）。该任务的可靠写法与本轮一致：muse.write（新建/覆盖/append 均通）；
小文件 `cp` 到不存在的目标可用；`rm` 后重建可用。两处独立印证：这是沙箱级间歇故障，
不是本骨架目录或 npm 自身的问题。本报告本身即用 muse.write 分段写就、逐段校验落盘。
