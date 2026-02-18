@echo off
REM Daily PostgreSQL Backup Script for Clinic System
REM Run this via Windows Task Scheduler

SET DEPLOY_DIR=C:\ClinicSystem\deploy
SET BACKUP_DIR=%DEPLOY_DIR%\backups
SET LOG_FILE=%BACKUP_DIR%\backup.log

echo [%date% %time%] Starting daily backup... >> %LOG_FILE%

REM Create backup directory if not exists
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

REM Run backup inside Docker container
docker exec clinic-postgres sh -c "PGPASSWORD='%DB_PASSWORD%' pg_dump -U clinic_admin -d clinic_db --format=custom --compress=9 -f /backups/clinic_db_%date:~-4%%date:~3,2%%date:~0,2%.sql"

if %ERRORLEVEL% EQU 0 (
    echo [%date% %time%] Backup completed successfully >> %LOG_FILE%
) else (
    echo [%date% %time%] Backup FAILED! >> %LOG_FILE%
)

REM Clean up backups older than 30 days
forfiles /P "%BACKUP_DIR%" /M "clinic_db_*.sql" /D -30 /C "cmd /c del @file" 2>nul

echo [%date% %time%] Daily backup task finished >> %LOG_FILE%
