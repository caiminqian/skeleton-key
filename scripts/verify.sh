#!/usr/bin/env bash
# Task-completion hook: repo guard + lint + typecheck + unit tests + the single PBT.
# Run `npm install` in packages/scaffold, apps/boo-board, and apps/cauldron first.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "== repo guard =="
bash scripts/check-repo-guard.sh

echo "== scaffold: typecheck + tests (rate-limiter PBT, CSV, tokens) =="
npm --prefix packages/scaffold run typecheck
npm --prefix packages/scaffold test

for app in boo-board cauldron; do
  echo "== $app: lint =="
  npm --prefix "apps/$app" run lint
  echo "== $app: typecheck =="
  npm --prefix "apps/$app" run typecheck
  echo "== $app: unit tests =="
  npm --prefix "apps/$app" test
done

echo "verify: OK"
