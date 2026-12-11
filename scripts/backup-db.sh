#!/usr/bin/env bash
set -euo pipefail

# EduTrack PostgreSQL kunlik zaxira nusxa skripti (14 kundan eski fayllarni tozalaydi)
BACKUP_DIR="${BACKUP_DIR:-$(cd "$(dirname "$0")/.." && pwd)/backups}"
mkdir -p "$BACKUP_DIR"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

DB_NAME="${DB_NAME:-edutrack}"
DB_USER="${DB_USER:-edutrack}"
STAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/edutrack_${STAMP}.sql.gz"

docker exec edutrack-db pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$OUT_FILE"
find "$BACKUP_DIR" -type f -name 'edutrack_*.sql.gz' -mtime +14 -delete

echo "Backup saqlandi: $OUT_FILE"
