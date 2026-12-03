# Kiro evidence

This directory is intentionally empty of screenshots. **No Kiro capability has
been verified in this preparation environment.** Do not treat the presence of
steering/spec/hook files as proof that Kiro executed them.

## What must be captured (plan §9 item 1 + gate A5)

Create `kiro-availability-<YYYY-MM-DD>.md` after the user verifies, with one
screenshot per row:

| Capability | How to trigger | Status |
|---|---|---|
| Spec | Create a spec from `.kiro/specs/_template/` and accept requirements → design → tasks | PENDING |
| Steering | Confirm `.kiro/steering/*.md` are loaded in the workspace | PENDING |
| Hooks | Save a `.ts` file and confirm the format+typecheck hook fires | PENDING |
| MCP | Connect `.kiro/settings/mcp.json`, run one Playwright navigation | PENDING |
| PBT | Run `npm --prefix packages/scaffold test` from the Kiro terminal | PENDING |
| User ID | Record the Kiro user ID / AWS account ID for the credits form | PENDING |

## Gate A5 evidence

Capture one screen recording or a numbered screenshot sequence showing:

1. `.kiro/specs/boo-board/requirements.md` in the editor.
2. The generated `design.md` and `tasks.md`.
3. A task executed to produce a file under `apps/boo-board/src/`.
4. The test command output for that task.

Store files here in English, with descriptive names. Do not fabricate outputs;
if Kiro is unavailable in the region, the whole plan changes (plan §1.2).
