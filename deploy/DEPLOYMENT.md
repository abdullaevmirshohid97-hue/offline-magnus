# Clinic Management System - Deployment Guide

> **Target Environment:** Windows 11 Pro | LAN-only | IP: 192.168.1.10 | Docker Desktop

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Initial Setup](#2-initial-setup)
3. [Static IP Configuration](#3-static-ip-configuration)
4. [Windows Firewall Configuration](#4-windows-firewall-configuration)
5. [Deploy the Application](#5-deploy-the-application)
6. [LAN Printer Setup](#6-lan-printer-setup)
7. [Backup Configuration](#7-backup-configuration)
8. [Restore from Backup](#8-restore-from-backup)
9. [Cloudflare Tunnel Setup (Optional)](#9-cloudflare-tunnel-setup-optional)
10. [Security Hardening Checklist](#10-security-hardening-checklist)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Prerequisites

Before starting, ensure you have:

- **Windows 11 Pro** installed and updated
- **Docker Desktop for Windows** installed and running
  - Download from: https://www.docker.com/products/docker-desktop/
  - Enable WSL 2 backend during installation
- **Administrator access** to the Windows machine
- **Network access** to the local area network (LAN)

---

## 2. Initial Setup

1. Create the project directory:
   ```
   mkdir C:\ClinicSystem
   ```

2. Copy all project files to `C:\ClinicSystem`.

3. Navigate to the deploy directory:
   ```
   cd C:\ClinicSystem\deploy
   ```

4. Copy the environment template and edit it:
   ```
   copy .env.example .env
   notepad .env
   ```

5. **Change all default passwords** in the `.env` file:
   - Generate secure JWT secrets by running in PowerShell:
     ```powershell
     -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 64 | ForEach-Object {[char]$_})
     ```
   - Set a strong `DB_PASSWORD` (at least 16 characters, mixed case, numbers, symbols)
   - Set a strong `REDIS_PASSWORD`
   - Set unique `JWT_SECRET` and `JWT_REFRESH_SECRET` values

---

## 3. Static IP Configuration

The clinic server must have a fixed IP address (192.168.1.10) so all devices on the network can reliably connect.

1. Press **Win + I** to open **Settings**.
2. Go to **Network & Internet** > **Ethernet** (or Wi-Fi if applicable).
3. Click on your active network connection.
4. Click **Edit** next to **IP assignment**.
5. Change from **Automatic (DHCP)** to **Manual**.
6. Toggle **IPv4** to **On**.
7. Enter the following settings:
   - **IP address:** `192.168.1.10`
   - **Subnet mask:** `255.255.255.0`
   - **Gateway:** `192.168.1.1` (your router's IP)
   - **Preferred DNS:** `192.168.1.1` (or `8.8.8.8` if internet is available)
8. Click **Save**.

**Verify the configuration** by opening PowerShell and running:
```powershell
ipconfig
```
Confirm the IPv4 address shows `192.168.1.10`.

---

## 4. Windows Firewall Configuration

The firewall must allow clinic traffic (port 80) while blocking everything else.

### Allow HTTP Traffic (Port 80)

Open **PowerShell as Administrator** and run:

```powershell
# Allow inbound HTTP for the clinic system
New-NetFirewallRule -DisplayName "Clinic System HTTP" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow -Profile Private

# (Optional) Allow RDP for remote management
New-NetFirewallRule -DisplayName "Remote Desktop" -Direction Inbound -Protocol TCP -LocalPort 3389 -Action Allow -Profile Private
```

### Block Unnecessary Ports

```powershell
# Block Docker ports from being accessed externally (they should only be internal)
New-NetFirewallRule -DisplayName "Block Postgres External" -Direction Inbound -Protocol TCP -LocalPort 5432 -Action Block -Profile Any
New-NetFirewallRule -DisplayName "Block Redis External" -Direction Inbound -Protocol TCP -LocalPort 6379 -Action Block -Profile Any
```

### Verify Firewall Rules

```powershell
Get-NetFirewallRule -DisplayName "Clinic*" | Format-Table DisplayName, Direction, Action, Enabled
```

---

## 5. Deploy the Application

1. Open **PowerShell** and navigate to the deploy directory:
   ```
   cd C:\ClinicSystem\deploy
   ```

2. Build and start all containers:
   ```
   docker compose up -d --build
   ```

3. Wait for all services to become healthy (about 1-2 minutes):
   ```
   docker compose ps
   ```
   All services should show `healthy` or `running` status.

4. Run database migrations:
   ```
   docker exec clinic-backend npx prisma migrate deploy
   ```

5. Seed the database with initial data (first time only):
   ```
   docker exec clinic-backend npx prisma db seed
   ```

6. Open a browser and go to `http://192.168.1.10` to verify the system is running.

### Useful Commands

| Command | Description |
|---------|-------------|
| `docker compose ps` | Check status of all services |
| `docker compose logs -f backend` | View backend logs in real-time |
| `docker compose logs -f nginx` | View nginx access/error logs |
| `docker compose restart backend` | Restart the backend service |
| `docker compose down` | Stop all services |
| `docker compose up -d` | Start all services |

---

## 6. LAN Printer Setup

The system supports 80mm thermal receipt printers connected via USB or network.

### Option A: USB Printer on the Server

1. Connect the 80mm thermal printer to the server (192.168.1.10) via USB.
2. Open **Settings** > **Bluetooth & devices** > **Printers & scanners**.
3. Click **Add device** and wait for the printer to be detected.
4. Install the manufacturer's driver if prompted.
5. Right-click the printer > **Printer properties** > **Sharing** tab.
6. Check **Share this printer**.
7. Set a share name (e.g., `ClinicPrinter`).
8. Click **OK**.

### Option B: Network Printer

1. Connect the thermal printer to the LAN via Ethernet.
2. Configure the printer's IP address (consult manufacturer's manual):
   - Typical IP: `192.168.1.50` (or any unused IP on the network)
   - Subnet: `255.255.255.0`
   - Gateway: `192.168.1.1`
3. On the server, go to **Settings** > **Printers & scanners** > **Add device**.
4. Click **The printer that I want isn't listed**.
5. Select **Add a printer using TCP/IP address**.
6. Enter the printer's IP address and install.

### Connecting Client Computers

On each client computer:

1. Open **Settings** > **Printers & scanners** > **Add device**.
2. Click **The printer that I want isn't listed**.
3. Select **Select a shared printer by name**.
4. Enter: `\\192.168.1.10\ClinicPrinter`
5. Click **Next** and follow the prompts.

### Printing from the Application

The clinic system prints receipts using the browser's print dialog. Ensure:

1. The thermal printer is set as the **default printer** on each workstation.
2. Paper size is set to **80mm** in printer preferences.
3. Margins are set to **minimal** or **none**.

---

## 7. Backup Configuration

### Daily Automatic Backups

The daily backup script creates a compressed database dump inside the Docker container.

#### Set Up Daily Backup Task

1. Press **Win + R**, type `taskschd.msc`, press **Enter** to open Task Scheduler.
2. Click **Create Basic Task** in the right panel.
3. **Name:** `Clinic Daily Backup`
4. **Description:** `Daily PostgreSQL database backup for the clinic system`
5. Click **Next**.
6. **Trigger:** Select **Daily**, click **Next**.
7. **Start time:** `02:00:00` (2:00 AM), click **Next**.
8. **Action:** Select **Start a program**, click **Next**.
9. **Program/script:** `C:\ClinicSystem\deploy\backup\backup-daily.bat`
10. Click **Next**, then **Finish**.
11. Find the task in the list, right-click > **Properties**.
12. Check **Run whether user is logged on or not**.
13. Check **Run with highest privileges**.
14. Click **OK** and enter your Windows password.

### Weekly External Backup

For added safety, copy backups to an external hard drive weekly.

#### Set Up Weekly External Backup Task

1. Open **Task Scheduler** (Win + R > `taskschd.msc`).
2. Click **Create Basic Task**.
3. **Name:** `Clinic Weekly External Backup`
4. **Trigger:** Select **Weekly**, choose a day (e.g., Sunday), time `03:00:00`.
5. **Action:** **Start a program**.
6. **Program/script:** `C:\ClinicSystem\deploy\backup\backup-weekly-external.bat`
7. Complete the wizard.
8. Edit the task properties:
   - **Run whether user is logged on or not**
   - **Run with highest privileges**

> **Important:** Ensure the external hard drive is connected and the drive letter in `backup-weekly-external.bat` matches (default is `E:`). Edit the file if your drive uses a different letter.

### Verify Backups Are Working

1. Check the backup log:
   ```
   type C:\ClinicSystem\deploy\backups\backup.log
   ```

2. List backup files:
   ```
   dir C:\ClinicSystem\deploy\backups\clinic_db_*.sql
   ```

3. Backups older than 30 days are automatically deleted.

---

## 8. Restore from Backup

If you need to restore the database from a backup:

1. List available backups:
   ```
   dir C:\ClinicSystem\deploy\backups\clinic_db_*.sql
   ```

2. Stop the backend to prevent new writes:
   ```
   docker compose stop backend
   ```

3. Run the restore command (replace the filename with your backup):
   ```
   docker exec -it clinic-postgres sh -c "pg_restore -U clinic_admin -d clinic_db --clean --if-exists --no-owner --no-privileges /backups/clinic_db_20260218_020000.sql"
   ```

4. Restart the backend:
   ```
   docker compose start backend
   ```

5. Verify the system is working by logging in at `http://192.168.1.10`.

> **Warning:** Restoring a backup will overwrite all current data. Make sure you have a recent backup before restoring an older one.

---

## 9. Cloudflare Tunnel Setup (Optional)

If the clinic needs secure remote access over the internet (e.g., for the Director to check reports from home), you can set up a Cloudflare Tunnel. This provides HTTPS access without opening ports on the router.

> **Requirement:** Internet access on the server and a Cloudflare account (free tier works).

### Step 1: Create a Cloudflare Account and Add a Domain

1. Go to https://dash.cloudflare.com and create an account.
2. Add your domain (e.g., `clinic.example.com`).
3. Update your domain's nameservers to Cloudflare's (instructions provided on-screen).

### Step 2: Install cloudflared on Windows

1. Download cloudflared from: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
2. Install the `.msi` package.
3. Open PowerShell and verify:
   ```powershell
   cloudflared --version
   ```

### Step 3: Authenticate and Create a Tunnel

```powershell
# Login to Cloudflare (opens browser)
cloudflared tunnel login

# Create a tunnel
cloudflared tunnel create clinic-tunnel

# Note the tunnel ID displayed (e.g., a1b2c3d4-...)
```

### Step 4: Configure the Tunnel

Create `C:\ClinicSystem\.cloudflared\config.yml`:

```yaml
tunnel: <YOUR-TUNNEL-ID>
credentials-file: C:\Users\<YOUR-USER>\.cloudflared\<TUNNEL-ID>.json

ingress:
  - hostname: clinic.example.com
    service: http://localhost:80
  - service: http_status:404
```

### Step 5: Route DNS

```powershell
cloudflared tunnel route dns clinic-tunnel clinic.example.com
```

### Step 6: Run as a Windows Service

```powershell
cloudflared service install
```

The tunnel will now start automatically with Windows.

### Step 7: Restrict Access (Director Only)

1. Go to **Cloudflare Dashboard** > **Zero Trust** > **Access** > **Applications**.
2. Click **Add an application** > **Self-hosted**.
3. **Application name:** `Clinic System`
4. **Session duration:** `24 hours`
5. **Application domain:** `clinic.example.com`
6. Create a **policy**:
   - **Policy name:** `Director Access Only`
   - **Action:** Allow
   - **Include:** Emails ending in your director's email
7. Click **Save**.

### Alternative: Docker-based Tunnel

Instead of installing cloudflared on Windows, you can use the Docker service. Edit `docker-compose.yml` and uncomment the `cloudflared` section, then set your tunnel token:

1. Get the tunnel token from the Cloudflare Zero Trust dashboard.
2. Add to your `.env` file:
   ```
   CLOUDFLARE_TUNNEL_TOKEN=your-tunnel-token-here
   ```
3. Uncomment the `cloudflared` service in `docker-compose.yml`.
4. Run:
   ```
   docker compose up -d cloudflared
   ```

---

## 10. Security Hardening Checklist

Complete all items before the system goes live. Check each item as you complete it.

### Application Security

- [ ] Changed default admin credentials on first login
- [ ] All user passwords are strong (8+ characters, mixed case, numbers, symbols)
- [ ] Director MFA (TOTP) is enabled via the Security Settings page
- [ ] Account lockout is working (5 failed attempts = 15-minute lock)

### Infrastructure Secrets

- [ ] `JWT_SECRET` changed from default in `.env` file
- [ ] `JWT_REFRESH_SECRET` changed from default in `.env` file
- [ ] `DB_PASSWORD` changed from default in `.env` file
- [ ] `REDIS_PASSWORD` changed from default in `.env` file

### Network & Firewall

- [ ] Static IP `192.168.1.10` configured and verified
- [ ] Windows Firewall allows only port 80 (HTTP) inbound
- [ ] Windows Firewall blocks ports 5432 (Postgres) and 6379 (Redis) inbound
- [ ] Database is not exposed externally (Docker internal network only)
- [ ] RDP access restricted to authorized administrators only

### Backups

- [ ] Daily backup scheduled in Windows Task Scheduler (2:00 AM)
- [ ] Weekly external backup scheduled (Sunday 3:00 AM)
- [ ] External hard drive connected and verified
- [ ] Backup restoration tested successfully at least once
- [ ] Backup log files reviewed for errors

### Nginx & Headers

- [ ] Nginx security headers active (X-Frame-Options, CSP, etc.)
- [ ] `server_tokens off` is set (hides Nginx version)
- [ ] Login rate limiting active (3 requests/minute)
- [ ] API rate limiting active (30 requests/second)

### Monitoring

- [ ] Audit logs enabled and reviewed
- [ ] Docker healthchecks passing for all services
- [ ] Error logs reviewed (`docker compose logs`)

---

## 11. Troubleshooting

### Services Won't Start

```powershell
# Check container status and health
docker compose ps

# View logs for a specific service
docker compose logs backend
docker compose logs postgres
docker compose logs nginx

# Restart all services
docker compose down
docker compose up -d
```

### Cannot Access http://192.168.1.10

1. Verify the server IP:
   ```powershell
   ipconfig
   ```
2. Check if Nginx is running:
   ```powershell
   docker compose ps nginx
   ```
3. Check if port 80 is open:
   ```powershell
   Test-NetConnection -ComputerName 192.168.1.10 -Port 80
   ```
4. Check Windows Firewall rules:
   ```powershell
   Get-NetFirewallRule -DisplayName "Clinic*"
   ```

### Database Connection Errors

```powershell
# Check if Postgres is healthy
docker compose ps postgres

# View Postgres logs
docker compose logs postgres

# Test database connection
docker exec clinic-postgres pg_isready -U clinic_admin -d clinic_db
```

### Backup Failures

1. Check the backup log:
   ```powershell
   Get-Content C:\ClinicSystem\deploy\backups\backup.log -Tail 20
   ```
2. Verify the Postgres container is running:
   ```powershell
   docker exec clinic-postgres pg_isready
   ```
3. Try a manual backup:
   ```powershell
   docker exec clinic-postgres sh -c "pg_dump -U clinic_admin -d clinic_db --format=custom -f /backups/manual_backup.sql"
   ```

### Performance Issues

```powershell
# Check resource usage
docker stats

# Check Postgres slow queries (logged queries > 1 second)
docker compose logs postgres | findstr "duration"
```

---

## Quick Reference Card

| Item | Details |
|------|---------|
| Server IP | `192.168.1.10` |
| Web URL | `http://192.168.1.10` |
| Default Port | 80 (HTTP) |
| Database | PostgreSQL 16 (internal, port 5432) |
| Cache | Redis 7 (internal, port 6379) |
| Backup Location | `C:\ClinicSystem\deploy\backups\` |
| Backup Schedule | Daily at 2:00 AM |
| External Backup | Weekly on Sunday at 3:00 AM |
| Backup Retention | 30 days |
| Config File | `C:\ClinicSystem\deploy\.env` |
| Docker Compose | `C:\ClinicSystem\deploy\docker-compose.yml` |
