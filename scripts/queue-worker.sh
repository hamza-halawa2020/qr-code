#!/usr/bin/env bash

APP_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
PHP_BIN="${PHP_BIN:-/opt/alt/php84/usr/bin/php}"
LOG_FILE="$APP_DIR/storage/logs/queue-worker.log"
LOCK_FILE="/tmp/roaya-dashboard-queue-worker.lock"

cd "$APP_DIR" || exit 1
mkdir -p "$(dirname "$LOG_FILE")"
exec >> "$LOG_FILE" 2>&1

printf '[%s] queue worker cron started\n' "$(date '+%Y-%m-%d %H:%M:%S %z')"

if [[ ! -x "$PHP_BIN" ]]; then
    printf 'PHP executable not found: %s\n' "$PHP_BIN"
    exit 1
fi

if ! command -v flock >/dev/null 2>&1; then
    echo 'flock is required to prevent overlapping cron workers.'
    exit 1
fi

flock -n -E 75 "$LOCK_FILE" "$PHP_BIN" artisan queue:work \
    --stop-when-empty --sleep=1 --tries=5 --timeout=120 --max-time=50
status=$?

if [[ "$status" -eq 75 ]]; then
    printf '[%s] another queue worker is still running; skipped\n' "$(date '+%Y-%m-%d %H:%M:%S %z')"
    exit 0
fi

printf '[%s] queue worker cron finished with status %s\n' "$(date '+%Y-%m-%d %H:%M:%S %z')" "$status"
exit "$status"
