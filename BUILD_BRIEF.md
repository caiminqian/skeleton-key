# Skeleton Key 第一阶段任务书：准备 + 骨架（opencode 执行）

工作依据：`~/workspace/kiroween/PLAN-opencode-v2.md`（v2，560 行），重点 §2（Skeleton Key 全部）、§5.5 清单 A（11/22 gate）、§6.1 checklist、§9 待办。
工作目录：`~/workspace/kiroween/skeleton-key/`（只改这里的本地文件）。

## 任务：搭建 Skeleton Key 骨架（第一阶段，不要一次做完全部）

### 1. 仓库结构（v2 §2.4，Skeleton Crew 硬要求）

```
skeleton-key/
├── apps/
│   ├── boo-board/          # 应用 A：独立目录
│   │   ├── README.md       # 含可复制的单独启动命令（≤3 行）
│   │   ├── package.json
│   │   └── data/dev.sqlite （启动时自动 seed 生成也可）
│   └── cauldron/           # 应用 B：独立目录
│       ├── README.md
│       ├── package.json
│       └── data/dev.sqlite
├── packages/
│   └── scaffold/           # 模板本体（两个 app 都可引用，但都不依赖对方目录）
├── .kiro/                  # steering / specs / hooks / agents
│   ├── steering/product.md、tech.md、structure.md、conventions.md
│   ├── specs/（spec 模板：requirements/design/tasks 三件套骨架 + 验收标准写法；
│   │           另给 boo-board、cauldron 各一份完整 spec）
│   ├── hooks/（2 个 hook：保存时格式化 + typecheck；任务完成时跑 lint + 单测 + PBT；
│   │          提交前校验 .kiro 未被忽略 + 许可证存在）
│   └── agents/reviewer.md（自定义 reviewer agent，只做 code review 不改码；可选，不阻塞主流程）
├── .github/workflows/ci.yml
├── LICENSE                 # MIT（与 v2 一致；如 v2 另有指定以 v2 为准）
├── README.md               # 锁定 Next.js 等版本号，写清两个 app 的启动方式
└── docs/how-we-built-it.md # “同一套 scaffold，两种 app”的差异点
```

验收：干净 clone 后，只进入其中一个 app 目录执行 `npm install && npm run dev` 即可启动该 app，不需要先构建另一个 app。

### 2. 技术栈（v2 §2.6，收敛后）

Node 20 LTS + Next.js（App Router，2026-11-15 当天 npm 稳定版，README 锁定版本号）+ TypeScript strict + Tailwind + better-sqlite3（单文件 SQLite）+ Vitest + fast-check + Playwright + GitHub Actions + 单容器部署（Dockerfile）。
明确**不引入**：Hono、D1、Vercel、SSE、第二个数据库。
启动时自动 seed 演示数据（免费层磁盘是否持久未核实，重启后评委仍看到内容）。

### 3. 两个 app 最小可跑（v2 §2.3）

- **Boo Board**（实时留言墙）：发帖、5 秒轮询刷新列表、限流、种子数据。不做登录、不做审核 UI（审核只留后端字段）。1 个主流程 + 1 个差异功能。
- **Cauldron**（数据看板）：CSV 导入、一次性聚合、一张图表、token 保护的管理端。不做缓存层。管理端 token 与测试步骤写进 README/Devpost 说明草稿（不要写真实生产 token，写占位与获取方式）。
- 全局只 **1 条 PBT**（限流器不变量，注入时钟，不用真实等待）+ **1 个 MCP 证据**（Playwright MCP，一条端到端用例）。

### 4. 本地验证（实测，写实话）

- 两个 app 各自单独启动并返回 HTTP 200（记录命令、端口、输出摘要）。
- 单容器能构建（`docker build`；如本机无 docker，写明未跑、不要编造）。
- CI 配置在位；本地能跑 lint + typecheck + 单测就写实测结果，跑不了就写明未跑、不要编造绿。

### 5. 硬约束

- 只改 `~/workspace/kiroween/skeleton-key/` 下的本地文件。
- 不登录任何账号、不建 GitHub 仓库、不提交 Devpost、不发视频、不付费、不碰长江杯和支付宝已提交作品、不改 `PLAN-opencode-v2.md` 本身。
- Kiro 可用性验证、请假、托管实测、credits 申请、Devpost 草稿是留给用户的待办，**不要编造已验证**；凡未实测的一律写“待实测/待用户确认”。
- 不要一次做完 Day 1–3 的全部内容：本次只做准备 + 骨架 + 两个 app 最小可跑；12/01–12/03 的 Day 1–3（完整主流程、部署双 URL、文档定稿、视频素材）留待后续。

### 6. 产出

- 本地骨架代码（见上）。
- `~/workspace/kiroween/skeleton-key/BUILD-REPORT.md`，写清：做了什么、每个 app 怎么单独启动（逐条可复制命令）、本地实测结果（启动/构建/测试各通过与否，附命令与输出摘要）、未完成的部分（留到 12/01–12/03 的 Day 1–3 做）、清单 A 里 A1–A5 各自过没过（逐条打勾/未过原因）。
