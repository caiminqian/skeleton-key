#!/usr/bin/env bash
# Start both apps + the reverse proxy for the single-container deployment
# (PLAN §2.4.1). Any one process exiting stops the whole container, so the
# hosting platform restarts it. Requires a production build first
# (`npm run build` in each app with BASE_PATH set, as the Dockerfile does).
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-3000}"
BOO_BOARD_PORT="${BOO_BOARD_PORT:-3001}"
CAULDRON_PORT="${CAULDRON_PORT:-3002}"

mkdir -p "$ROOT/apps/boo-board/data" "$ROOT/apps/cauldron/data"

pids=()
cleanup() {
  kill "${pids[@]}" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 143' TERM INT

(
  cd "$ROOT/apps/boo-board"
  BASE_PATH=/boo-board PORT="$BOO_BOARD_PORT" HOSTNAME=0.0.0.0 NODE_ENV=production \
    exec node node_modules/next/dist/bin/next start -p "$BOO_BOARD_PORT" -H 0.0.0.0
) &
pids+=($!)

(
  cd "$ROOT/apps/cauldron"
  BASE_PATH=/cauldron PORT="$CAULDRON_PORT" HOSTNAME=0.0.0.0 NODE_ENV=production \
    exec node node_modules/next/dist/bin/next start -p "$CAULDRON_PORT" -H 0.0.0.0
) &
pids+=($!)

(
  PORT="$PORT" \
  BOO_BOARD_UPSTREAM="http://127.0.0.1:$BOO_BOARD_PORT" \
  CAULDRON_UPSTREAM="http://127.0.0.1:$CAULDRON_PORT" \
    exec node "$ROOT/scripts/reverse-proxy.mjs"
) &
pids+=($!)

# wait -n: return when the first child exits, with its exit status.
wait -n
status=$?
echo "start.sh: a child exited with status $status, stopping the container"
exit "$status"
