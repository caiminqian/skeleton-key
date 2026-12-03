# Tasks: <feature name>

> One task must be independently verifiable. A task is done only when its
> verification command has been run and its output recorded.

## Status legend

- `[ ]` not started
- `[~]` in progress
- `[x]` implemented and verified by the named command
- `[!]` blocked (write the blocker and the unblock condition)

## Tasks

- [ ] **T1 — <verb> <object>.** Files: `path`. Verify: `<command>`.
- [ ] **T2 — <verb> <object>.** Files: `path`. Verify: `<command>`.
- [ ] **T3 — Add acceptance tests.** Files: `path`. Verify: `<command>`.
- [ ] **T4 — Update README with a copy-pasteable command (≤3 lines).**
      Verify: run the block in a clean shell.

## Definition of done

- [ ] Every requirement has at least one passing acceptance criterion.
- [ ] `bash scripts/verify.sh` passes.
- [ ] No new dependency without a line in `.kiro/steering/tech.md`.
- [ ] The README command starts the app from its own directory alone.
