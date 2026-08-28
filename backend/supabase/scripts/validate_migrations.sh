#!/usr/bin/env bash
# Validate the Supabase migrations against a throwaway PostgreSQL + PostGIS
# cluster (no Docker / Supabase CLI required). Applies every migration in order
# and runs PostGIS smoke queries. Used locally and in CI.
set -euo pipefail

# Ensure PostgreSQL + PostGIS are available (self-bootstrap on Debian/Ubuntu).
if ! ls /usr/lib/postgresql/*/bin/initdb >/dev/null 2>&1; then
  echo "==> PostgreSQL/PostGIS not found; installing via apt"
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq postgresql postgresql-postgis
fi

PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}"
MIGRATIONS_DIR="$(cd "$(dirname "$0")/../migrations" && pwd)"
SEED_FILE="$(cd "$(dirname "$0")/.." && pwd)/seed.sql"
PORT="${PGPORT:-55432}"
PGDATA="$(mktemp -d)"
SOCK="$(mktemp -d)"

cleanup() {
  "$PGBIN/pg_ctl" -D "$PGDATA" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$PGDATA" "$SOCK"
}
trap cleanup EXIT

echo "==> initdb ($PGBIN)"
"$PGBIN/initdb" -D "$PGDATA" -U postgres --auth=trust >/dev/null

echo "==> start cluster on socket $SOCK (port $PORT)"
"$PGBIN/pg_ctl" -D "$PGDATA" \
  -o "-p $PORT -k $SOCK -c listen_addresses=''" -w start >/dev/null

PSQL=("$PGBIN/psql" -h "$SOCK" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q)

"${PSQL[@]}" -c "CREATE DATABASE scnz;" >/dev/null

for f in $(ls "$MIGRATIONS_DIR"/*.sql | sort -V); do
  echo "==> applying $(basename "$f")"
  "${PSQL[@]}" -d scnz -f "$f" >/dev/null
done

echo "==> applying seed.sql"
"${PSQL[@]}" -d scnz -f "$SEED_FILE" >/dev/null

echo "==> smoke checks"
"${PSQL[@]}" -d scnz -c "
  INSERT INTO avg_speed_corridors
    (nzta_ref, entry_geom, exit_geom, direction_label, segments, total_length_m, weighted_limit_kmh)
  VALUES
    ('E000001',
     ST_SetSRID(ST_MakePoint(174.71, -36.40), 4326)::geography,
     ST_SetSRID(ST_MakePoint(174.71, -36.356033), 4326)::geography,
     'Warkworth -> Matakana',
     '[{\"length_m\":4889,\"speed_limit_kmh\":80}]'::jsonb,
     4889, 80);
"
DIST=$("${PSQL[@]}" -d scnz -tAc "
  SELECT round(ST_Distance(entry_geom, exit_geom))::int
  FROM avg_speed_corridors WHERE nzta_ref='E000001';
")
echo "    PostGIS entry->exit distance: ${DIST} m (expected ~4889)"

echo "==> table + object summary"
"${PSQL[@]}" -d scnz -c "
  SELECT 'assets' AS obj, count(*) FROM assets
  UNION ALL SELECT 'corridors', count(*) FROM avg_speed_corridors
  UNION ALL SELECT 'devices', count(*) FROM devices
  UNION ALL SELECT 'reports', count(*) FROM reports;
"
"${PSQL[@]}" -d scnz -tAc "SELECT 'decay@60min=' || round(decay_confidence(1.0, now() - interval '60 minutes')::numeric, 3);"
"${PSQL[@]}" -d scnz -tAc "SELECT 'postgis=' || postgis_version();"

echo "==> OK: all migrations applied with PostGIS."
