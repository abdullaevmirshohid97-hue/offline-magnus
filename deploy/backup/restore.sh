#!/bin/bash
set -euo pipefail

if [ $# -eq 0 ]; then
  echo "Usage: restore.sh <backup_file>"
  echo ""
  echo "Available backups:"
  ls -la /backups/clinic_db_*.sql 2>/dev/null || echo "  No backups found"
  exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Error: Backup file not found: $BACKUP_FILE"
  exit 1
fi

echo "WARNING: This will overwrite the current database!"
echo "Backup file: $BACKUP_FILE"
echo "Press Ctrl+C to cancel, or wait 10 seconds to continue..."
sleep 10

echo "[$(date)] Starting database restore..."

PGPASSWORD="${POSTGRES_PASSWORD:-ClinicSecurePass2024!}" pg_restore \
  -h postgres \
  -U "${POSTGRES_USER:-clinic_admin}" \
  -d "${POSTGRES_DB:-clinic_db}" \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  "$BACKUP_FILE"

echo "[$(date)] Database restored successfully from: $BACKUP_FILE"
