# A5: Kiro spec → design → tasks → code chain (run once, 2026-11-21)

Checklist A5 (PLAN-opencode-v2 §5.5): "Kiro spec → design → tasks → code chain runs once on a minimal page (screenshots in docs/kiro/)".

## What was run

- **Where:** Kiro Web, Vibe-mode session, in the Kiro cloud workspace (`/projects/sandbox/a5-minimal-page/`). Model reported by the session: Claude Opus 5.5.
- **Minimal page:** Boo Board "post a message → list refreshes without reload". It is a standalone page with zero npm dependencies (Node built-ins only), because this sandbox has no npm registry access. It is **not** the Boo Board app code in `skeleton-key/` (that source has not arrived here yet).
- **Runtime:** Node v22.23.4 and Node v20.20.2 (both ran the full test suite).

## The chain, step by step (local git history is the evidence)

| Step | Commit | Files | Screenshot |
|---|---|---|---|
| Spec: requirements (EARS acceptance criteria) | `6230f77` | `.kiro/specs/boo-board-post-refresh/requirements.md` | `01-spec-requirements.png` |
| Spec: design (components mapped to requirements) | `6230f77` | `.kiro/specs/boo-board-post-refresh/design.md` | `02-spec-design.png` |
| Spec: tasks (each task links its requirements) | `6230f77` | `.kiro/specs/boo-board-post-refresh/tasks.md` | `03-spec-tasks.png` |
| Code, tasks 1–2: store + rate limiter + tests | `e840b47` | `src/store.js`, `src/rate-limit.js`, `test/store.test.js`, `test/rate-limit.test.js` | — |
| Code, task 3: HTTP server + tests (page HTML also landed in this commit) | `ad8bf6c` | `src/server.js`, `test/server.test.js`, `public/index.html` | `04-code-diff.png` |
| Code, task 4: headless-browser check of the page | `ad5c9e7` | `tools/capture.js` | `05-run-before-post.png`, `06-run-after-post.png` |

Each code commit also ticks its task in `tasks.md` (`[ ]` → `[x]`).

## What the tests caught

The first full test run failed 7/8 (`a5-test-output-node22-first-run-FAILED.txt`, line 21: `not ok 4 - post 201, invalid 400, 6th post 429`, `429 !== 201`). The server applied the rate limit before validating the text, so a rejected empty post (400) used up one of the 5 slots. Requirement 4.1 limits stored posts, so the fix moves validation ahead of the limiter. After the fix: 8/8 pass on Node 22 and Node 20 (`a5-test-output-node22.txt`, `a5-test-output-node20.txt`).

The pre-fix version of `server.js` was never committed, so `04-code-diff.png` shows the fixed file as a new file. The before/after evidence for the fix is the failed and passing test logs, not the diff.

## Running result

`tools/capture.js` starts the real server in-process and drives it with headless Chromium (`chrome-headless-shell` from the sandbox's Playwright install). Result (`a5-browser-check.json`): list had 3 items before the post and 4 after; the new post is first; a `window` marker set before posting survived, so the list updated without a full page reload.

## Limits (for the user to judge whether this counts as A5)

1. The requirements, design and tasks files were written by the Kiro Web agent in a Vibe-mode chat, in Kiro's `.kiro/specs/<feature>/` format. This session has no separate spec-mode UI, so there is no screenshot of a Kiro spec panel. If the gate needs evidence from Kiro's spec mode (IDE or a Spec-mode Web session), A5 must be repeated there.
2. The page is standalone. It reuses Boo Board's rules (5-second polling, 5 posts/minute) but none of its code, Next.js, or SQLite.
3. Not yet exercised: steering, hooks, MCP and PBT as Kiro features (§1.2 item 1). The randomized rate-limit test in `test/rate-limit.test.js` is a hand-written property-style test, not fast-check.
4. Credits used by this run: not visible from inside the session; check https://app.kiro.dev/account/usage .
