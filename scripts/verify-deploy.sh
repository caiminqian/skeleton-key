#!/usr/bin/env bash
# Acceptance for the single-container deployment (PLAN §2.4.1).
# Run against a local container or the public deployment:
#   BASE_URL=http://127.0.0.1:3000 bash scripts/verify-deploy.sh
# Read-only by default. Set VERIFY_WRITE=1 to also POST one test message
# through the proxy (writes a row — only use against a throwaway container,
# never against the public deployment).
set -uo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:${PORT:-3000}}"
BASE_URL="${BASE_URL%/}"
FAIL=0

say() { printf '%s\n' "$*"; }
pass() { say "PASS: $*"; }
fail() { say "FAIL: $*"; FAIL=1; }

# $1 = label, $2 = expected HTTP status, $3 = expected body substring, $4+ = curl args...
# Single request: body + status are captured together (a POST must not run twice).
check() {
  local label="$1" want_status="$2" want_body="$3"
  shift 3
  local out body status
  out="$(curl -sS -w '\n%{http_code}' --max-time 10 "$@" 2>/tmp/verify-deploy-curl.err)" || {
    fail "$label (curl error: $(cat /tmp/verify-deploy-curl.err))"
    return
  }
  status="${out##*$'\n'}"
  body="${out%$'\n'*}"
  if [ "$status" != "$want_status" ]; then
    fail "$label (HTTP $status, want $want_status)"
    return
  fi
  if [ -n "$want_body" ] && ! printf '%s' "$body" | grep -qF "$want_body"; then
    fail "$label (HTTP $status but body lacks '$want_body')"
    return
  fi
  pass "$label (HTTP $status)"
}

say "== verify-deploy against $BASE_URL =="

# Wait for the container to come up (cold start can take a while).
ready=0
for _ in $(seq 1 30); do
  if curl -fsS --max-time 5 "$BASE_URL/boo-board/healthz" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 2
done
if [ "$ready" != 1 ]; then
  fail "container did not answer /boo-board/healthz within 60s"
  exit 1
fi
pass "container answers /boo-board/healthz within 60s"

check "GET /boo-board/healthz" 200 '"app":"boo-board"' "$BASE_URL/boo-board/healthz"
check "GET /cauldron/healthz" 200 '"app":"cauldron"' "$BASE_URL/cauldron/healthz"
check "GET / (landing links both apps)" 200 '/boo-board/' "$BASE_URL/"
# Note: Next.js (trailingSlash: false) answers the trailing-slash form
# /boo-board/ with a 308 redirect to /boo-board, so the homepage checks
# use the canonical no-trailing-slash form — the redirect itself is
# correct Next.js behaviour, not a proxy bug.
check "GET /boo-board (seeded home)" 200 'Boo Board' "$BASE_URL/boo-board"
check "GET /boo-board/api/posts (seed non-empty)" 200 'Morticia' "$BASE_URL/boo-board/api/posts"
check "GET /cauldron (seeded dashboard)" 200 'Seeded demo data' "$BASE_URL/cauldron"
check "GET /cauldron (seeded dashboard)" 200 'Cauldron' "$BASE_URL/cauldron"

if [ "${VERIFY_WRITE:-0}" = "1" ]; then
  check "POST /boo-board/api/posts (write path)" 201 '' \
    -X POST -H 'Content-Type: application/json' \
    -d '{"author":"Verify","body":"verify-deploy probe"}' \
    "$BASE_URL/boo-board/api/posts"
  check "GET /boo-board/api/posts (probe visible)" 200 'Verify' "$BASE_URL/boo-board/api/posts"
fi

if [ "$FAIL" = 0 ]; then
  say "verify-deploy: OK"
  exit 0
else
  say "verify-deploy: FAILED"
  exit 1
fi
