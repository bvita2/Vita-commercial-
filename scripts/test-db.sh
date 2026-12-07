#!/usr/bin/env bash
# Spins up a throwaway local Postgres, applies the Supabase shim + migrations,
# and runs supabase/tests/db_test.sql. Requires Postgres 15+ binaries.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DATA="$(mktemp -d)"
PORT="${PGPORT_TEST:-55432}"
RUNAS=""
if [ "$(id -u)" = "0" ]; then RUNAS="runuser -u postgres --"; chown postgres "$DATA"; fi

cleanup() { $RUNAS "$PGBIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT

$RUNAS "$PGBIN/initdb" -D "$DATA" -U postgres -A trust >/dev/null
$RUNAS "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp -c listen_addresses=''" -l "$DATA/log" start -w >/dev/null

PSQL=("$PGBIN/psql" -h /tmp -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -c "create database vita_test" >/dev/null
"${PSQL[@]}" -d vita_test -f "$ROOT/supabase/tests/supabase_shim.sql" >/dev/null
for f in "$ROOT"/supabase/migrations/*.sql; do
  case "$f" in *storage.sql) echo "skip (Supabase-only): $(basename "$f")"; continue;; esac
  echo "apply: $(basename "$f")"
  "${PSQL[@]}" -d vita_test -f "$f" >/dev/null
done
"${PSQL[@]}" -d vita_test -f "$ROOT/supabase/tests/db_test.sql"
