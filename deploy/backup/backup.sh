#!/bin/bash
set -euo pipefail

BACKUP_DIR="/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/clinic_db_${TIMESTAMP}.sql.gz"
KEEP_DAYS=30

echo "[$(date)] Starting database backup..."

PGPASSWORD="${POSTGRES_PASSWORD:-ClinicSecurePass2024!}" pg_dump \
  -h postgres \
  -U "${POSTGRES_USER:-clinic_admin}" \
  -d "${POSTGRES_DB:-clinic_db}" \
  --format=custom \
  --compress=9 \
  --file="${BACKUP_FILE%.gz}"

echo "[$(date)] Backup created: ${BACKUP_FILE%.gz}"
echo "[$(date)] Size: $(du -sh ${BACKUP_FILE%.gz} | cut -f1)"

find "${BACKUP_DIR}" -name "clinic_db_*.sql" -mtime +${KEEP_DAYS} -delete 2>/dev/null || true
echo "[$(date)] Cleaned up backups older than ${KEEP_DAYS} days"
echo "[$(date)] Backup completed successfully"
