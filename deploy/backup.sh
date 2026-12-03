#!/bin/sh
# Nightly database + media backup. Add to cron:  0 3 * * * /path/to/techieshelp/deploy/backup.sh
set -e
cd "$(dirname "$0")/.."
STAMP=$(date +%Y%m%d-%H%M)
mkdir -p backups
docker exec techieshelp-db pg_dump -U techieshelp techieshelp | gzip > "backups/db-$STAMP.sql.gz"
docker run --rm -v techieshelp_techieshelp_media:/m -v "$PWD/backups":/b alpine tar czf "/b/media-$STAMP.tgz" -C /m .
find backups -type f -mtime +14 -delete
