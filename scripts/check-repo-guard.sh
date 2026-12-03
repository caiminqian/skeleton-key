#!/usr/bin/env bash
# Fail if the repository loses one of the Kiroween/Skeleton Crew hard requirements.
set -euo pipefail

cd "$(dirname "$0")/.."

errors=0

require_file() {
  if [[ ! -f "$1" ]]; then
    echo "ERROR: missing required file: $1" >&2
    errors=$((errors + 1))
  fi
}

require_dir() {
  if [[ ! -d "$1" ]]; then
    echo "ERROR: missing required directory: $1" >&2
    errors=$((errors + 1))
  fi
}

require_dir ".kiro"
require_dir ".kiro/steering"
require_dir ".kiro/specs"
require_dir ".kiro/hooks"
require_dir "apps/boo-board"
require_dir "apps/cauldron"
require_dir "packages/scaffold"

for file in \
  LICENSE \
  README.md \
  .gitignore \
  docs/how-we-built-it.md \
  .github/workflows/ci.yml \
  .kiro/steering/product.md \
  .kiro/steering/tech.md \
  .kiro/steering/structure.md \
  .kiro/steering/conventions.md \
  apps/boo-board/README.md \
  apps/boo-board/package.json \
  apps/cauldron/README.md \
  apps/cauldron/package.json; do
  require_file "$file"
done

if [[ -f LICENSE ]] && ! grep -q "MIT License" LICENSE; then
  echo "ERROR: LICENSE does not look like the expected MIT license." >&2
  errors=$((errors + 1))
fi

if [[ -f .gitignore ]] && grep -Eq '^[[:space:]]*/?\.kiro/?[[:space:]]*$' .gitignore; then
  echo "ERROR: .gitignore explicitly ignores .kiro/." >&2
  errors=$((errors + 1))
fi

# Authoritative check when the script runs inside a Git work tree (CI and a
# real clone). The generated skeleton may not be a Git repository yet.
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if git check-ignore -q .kiro; then
    echo "ERROR: .kiro/ is ignored by Git in this work tree." >&2
    errors=$((errors + 1))
  fi
else
  echo "repo guard: not a Git work tree yet; skipped git check-ignore .kiro"
fi

for app in boo-board cauldron; do
  if [[ ! -f "apps/$app/package.json" ]]; then
    continue
  fi
  if ! grep -q 'file:../../packages/scaffold' "apps/$app/package.json"; then
    echo "ERROR: apps/$app does not depend on the shared scaffold package." >&2
    errors=$((errors + 1))
  fi
done

if [[ "$errors" -ne 0 ]]; then
  echo "repo guard: FAILED with $errors error(s)." >&2
  exit 1
fi

echo "repo guard: OK (.kiro tracked, LICENSE present, both app directories independent)"
