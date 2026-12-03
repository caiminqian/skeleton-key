#!/usr/bin/env bash
# Save hook: format the edited workspace and typecheck all three packages.
# Prettier is fetched at a pinned version so no extra root dependency is needed.
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ "$#" -gt 0 ]]; then
  targets=("$@")
else
  targets=(apps packages .kiro README.md docs)
fi

npx --yes prettier@3.10.1 --write "${targets[@]}"

npm --prefix packages/scaffold run typecheck
npm --prefix apps/boo-board run typecheck
npm --prefix apps/cauldron run typecheck

echo "format + typecheck: OK"
