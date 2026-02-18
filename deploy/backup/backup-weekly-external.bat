@echo off
REM Weekly Backup Copy to External HDD
REM Run via Windows Task Scheduler (weekly)
REM Configure EXTERNAL_DRIVE to your external HDD drive letter

SET EXTERNAL_DRIVE=E:
SET SOURCE_DIR=C:\ClinicSystem\deploy\backups
SET DEST_DIR=%EXTERNAL_DRIVE%\ClinicBackups
SET LOG_FILE=%SOURCE_DIR%\weekly_backup.log

echo [%date% %time%] Starting weekly external backup... >> %LOG_FILE%

REM Check if external drive is available
if not exist "%EXTERNAL_DRIVE%\" (
    echo [%date% %time%] ERROR: External drive %EXTERNAL_DRIVE% not found! >> %LOG_FILE%
    exit /b 1
)

REM Create destination directory
if not exist "%DEST_DIR%" mkdir "%DEST_DIR%"

REM Copy all recent backups
robocopy "%SOURCE_DIR%" "%DEST_DIR%" clinic_db_*.sql /MOT:7 /R:3 /W:10 /LOG+:%LOG_FILE%

if %ERRORLEVEL% LEQ 3 (
    echo [%date% %time%] Weekly external backup completed successfully >> %LOG_FILE%
) else (
    echo [%date% %time%] Weekly external backup completed with errors >> %LOG_FILE%
)
