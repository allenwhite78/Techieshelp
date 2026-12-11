#!/bin/sh
# Restore the Techies Help database alone from a deploy/backup.sh dump, without touching
# SAFC Stats or anything else on the droplet (a VM snapshot restore would roll back every site).
#
#   deploy/restore-db.sh test [backups/db-YYYYMMDD-HHMM.sql.gz]
#       Restores the dump into a throwaway Postgres container, prints table and row counts, then
#       removes the container. Changes nothing live. Run this once now, to prove the backups work.
#
#   deploy/restore-db.sh live backups/db-YYYYMMDD-HHMM.sql.gz
#       Replaces the live Techies Help database with the dump. Asks you to type the dump's name first.
#       It stops the techieshelp app, takes a fresh safety dump, drops and recreates the database,
#       restores, then starts the app again. Media files are not touched.
#
# With no file given, "test" uses the newest backups/db-*.sql.gz.
set -eu
cd "$(dirname "$0")/.."

MODE="${1:-}"
FILE="${2:-}"
[ -z "$FILE" ] && FILE=$(ls -1t backups/db-*.sql.gz 2>/dev/null | head -n 1 || true)
[ -n "$FILE" ] && [ -f "$FILE" ] || { echo "No dump found. Usage: $0 test|live [backups/db-...sql.gz]"; exit 1; }
gzip -t "$FILE" || { echo "$FILE is not a valid gzip file."; exit 1; }

case "$MODE" in
test)
  NAME="th-restore-test-$$"
  echo "Restoring $FILE into a throwaway container ($NAME)..."
  docker run -d --rm --name "$NAME" -e POSTGRES_USER=techieshelp -e POSTGRES_PASSWORD=restore-test -e POSTGRES_DB=techieshelp postgres:16-alpine >/dev/null
  trap 'docker stop "$NAME" >/dev/null 2>&1 || true' EXIT
  i=0
  until docker exec "$NAME" pg_isready -U techieshelp -d techieshelp >/dev/null 2>&1; do
    i=$((i + 1)); [ "$i" -gt 60 ] && { echo "Postgres didn't start."; exit 1; }; sleep 1
  done
  sleep 2
  gunzip -c "$FILE" | docker exec -i "$NAME" psql -q -v ON_ERROR_STOP=1 -U techieshelp -d techieshelp >/dev/null
  docker exec "$NAME" psql -U techieshelp -d techieshelp -At -c "analyze" >/dev/null
  echo "Restored. Rows in the main tables:"
  for t in apps articles guides walkthroughs cheat_sheets redirects payload_migrations; do
    echo "  $t: $(docker exec "$NAME" psql -U techieshelp -d techieshelp -At -c "select count(*) from $t" 2>/dev/null || echo 'missing')"
  done
  echo "Total tables: $(docker exec "$NAME" psql -U techieshelp -d techieshelp -At -c "select count(*) from information_schema.tables where table_schema='public'")"
  echo "OK: the dump restores cleanly. The throwaway container is removed now."
  ;;
live)
  [ -n "${2:-}" ] || { echo "For a live restore, name the dump explicitly."; exit 1; }
  echo "This REPLACES the live Techies Help database with $FILE."
  echo "SAFC Stats and the other sites are not touched. Media files are not touched."
  printf "Type the dump's file name (%s) to continue: " "$(basename "$FILE")"
  read -r CONFIRM
  [ "$CONFIRM" = "$(basename "$FILE")" ] || { echo "Cancelled."; exit 1; }
  STAMP=$(date +%Y%m%d-%H%M)
  mkdir -p backups
  echo "Stopping the app..."
  docker compose stop techieshelp
  echo "Safety dump of the current database: backups/db-before-restore-$STAMP.sql.gz"
  docker exec techieshelp-db pg_dump -U techieshelp techieshelp | gzip > "backups/db-before-restore-$STAMP.sql.gz"
  echo "Recreating the database..."
  docker exec techieshelp-db psql -q -U techieshelp -d postgres -c "drop database techieshelp with (force)"
  docker exec techieshelp-db psql -q -U techieshelp -d postgres -c "create database techieshelp owner techieshelp"
  echo "Restoring..."
  gunzip -c "$FILE" | docker exec -i techieshelp-db psql -q -v ON_ERROR_STOP=1 -U techieshelp -d techieshelp >/dev/null
  echo "Starting the app..."
  docker compose up -d techieshelp
  echo "Done. If the restored dump is older than the running code, the app applies any newer migrations on start."
  echo "To undo: $0 live backups/db-before-restore-$STAMP.sql.gz"
  ;;
*)
  echo "Usage: $0 test|live [backups/db-...sql.gz]"; exit 1 ;;
esac
