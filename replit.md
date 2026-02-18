# Clinic Management System - Production Hardened

## Overview
Offline-first clinic management system designed for Windows-based on-prem deployment. Built with NestJS backend, Next.js frontend, PostgreSQL database, and Prisma ORM. Includes Docker + Nginx configs for production deployment on a Director's notebook (192.168.1.10). Fully security-hardened with account lockout, MFA, password policies, and audit logging.

## Architecture
```
[LAN Clients] -> [Nginx :80] -> [Next.js Frontend :5000]
                              -> [NestJS Backend :3001] -> [PostgreSQL]
                                                        -> [Redis (session cache)]
```

## Security Features
- **Password Policy**: Min 8 chars, uppercase + lowercase + number required
- **Account Lockout**: 5 failed login attempts = 15-minute lock
- **MFA (TOTP)**: Two-factor authentication for Director role via authenticator app
- **Force Change Password**: Users must change default password on first login
- **Audit Logging**: LOGIN, LOGOUT, LOGIN_FAILED, PASSWORD_CHANGE, MFA_ENABLED, MFA_DISABLED, ACCOUNT_LOCKED, FORCED_RESET
- **Nginx Security Headers**: CSP, X-Frame-Options DENY, X-Content-Type-Options, Permissions-Policy, server_tokens off
- **Database Internal-Only**: PostgreSQL not exposed externally (internal Docker network)
- **Rate Limiting**: Login 3/min, API 30/s via Nginx + NestJS throttler
- **JWT**: 15-min access tokens, 7-day refresh tokens with rotation detection

## Phase 2 Features
- **i18n (UZ/RU/EN)**: Full translation system with no hardcoded text. Backend Accept-Language support.
- **Dark Mode**: CSS variable-based theme system with toggle in navigation bar.
- **Reception Billing Workflow**: Single-screen, max 3-4 clicks. F2/Ctrl+Enter/ESC shortcuts.
- **Receipt Printing**: 80mm thermal printer support via CSS @media print.
- **Director Dashboard**: Revenue KPIs, daily procedures, occupancy %, debt summary, top procedures.
- **Security Settings Page**: Change password, force reset, MFA setup, login history (all roles).

## Phase 3 Features (Room Grid & Doctors)
- **Department-Based Rooms**: DEPT1 (4 floors × 10 rooms × 2 beds = 80 beds), DEPT2 (3 floors × 6 rooms × 2 beds + 4 lux rooms × 1 bed = 40 beds)
- **Room Grid View**: Visual grid with department tabs, floor accordion, color-coded cards (green=full, yellow=partial, white=empty, purple=lux, red=debt)
- **Doctor Management**: Full CRUD for doctors with specialty, phone, active status. Director-only create/update/deactivate. Inline editing in Settings. Deactivation protection (cannot deactivate doctors with active admissions).
- **Enhanced Admissions**: Doctor assignment required, lux room max 1 patient, overbooking prevention
- **Occupancy Dashboard**: Per-department progress bars with total percentage, color legend
- **Room Detail Panel**: Click room to see bed details, patient info, doctor info, debt warnings, discharge button
- **Inline Admission**: Select patient + doctor from searchable lists, admit to specific bed

## Phase 4 Features (Doctor Attribution & Analytics)
- **Mandatory Doctor in Billing**: Doctor must be selected from searchable list during billing. No manual price input - prices come from procedure catalog only.
- **Doctor Analytics Dashboard**: Per-doctor performance table (active patients, procedures, revenue based on actual billed amounts, avg stay duration). Director-only.
- **Department Revenue**: 30-day revenue + debt breakdown by DEPT1/DEPT2 on Director Dashboard.
- **Auto-Print Receipt**: Receipt auto-prints after payment acceptance.
- **ProcedureLog Attribution**: When billing an admitted patient, ProcedureLog records are created linking procedure → doctor → admission.
- **Localized Error Messages**: All backend error messages use i18n system (en/ru/uz).

## Project Structure
- `/backend` - NestJS API server (TypeScript)
  - `/src/auth` - JWT auth with MFA, lockout, password policy, force-change
    - `dto/mfa-login.dto.ts` - Login with optional TOTP code
    - `dto/change-password.dto.ts` - Password change with policy validation
    - `dto/verify-totp.dto.ts` - TOTP verification
  - `/src/users` - User management (DIRECTOR role only)
  - `/src/patients` - Patient CRUD
  - `/src/rooms` - Room & bed management
  - `/src/admissions` - Admission tracking with bed occupancy
  - `/src/visits` - Daily visit records
  - `/src/procedures` - Procedure catalog with pricing history
  - `/src/invoices` - Invoice management with line items
  - `/src/payments` - Payment processing with auto-status update
  - `/src/billing` - Quick billing endpoint (invoice + payment in one call)
  - `/src/audit` - Audit log viewer (DIRECTOR only)
  - `/src/dashboard` - Enhanced dashboard with revenue KPIs
  - `/src/health` - Health check endpoint
  - `/src/prisma` - Prisma service (global)
  - `/src/common` - Guards, decorators, interceptors, filters, i18n messages
  - `/prisma/schema.prisma` - Full database schema (14 tables + security fields)
  - `/prisma/seed.ts` - Seeds users with new credentials
- `/frontend` - Next.js 14 app (App Router)
  - `/src/app/page.tsx` - Main app with MFA login, force-change-password, security tab
  - `/src/app/globals.css` - Theme system (light/dark mode)
  - `/src/lib/api.ts` - API client with auth, Accept-Language header
  - `/src/lib/i18n/` - Translation files (en, ru, uz) with security keys
  - `/src/components/SecuritySettings.tsx` - Change password, MFA, force reset, login history
  - `/src/components/BillingWorkflow.tsx` - Reception single-screen billing
  - `/src/components/DirectorDashboard.tsx` - KPI dashboard
  - `/src/components/ReceiptPrint.tsx` - 80mm thermal receipt
- `/deploy` - Production deployment configs
  - `docker-compose.yml` - Hardened with Redis, connection pooling, resource limits
  - `nginx/nginx.conf` - Security headers, CSP, rate limiting
  - `backup/` - Daily/weekly backup scripts + restore
  - `DEPLOYMENT.md` - Complete deployment, security, and backup guide

## Database Tables (16 total)
users (with security fields: failedLoginAttempts, lockedUntil, mustChangePassword, totpSecret, totpEnabled), patients, doctors, rooms (with department: DEPT1/DEPT2), beds, admissions (with doctorId), daily_visits, procedures, procedure_prices, procedure_logs, invoices, invoice_items, payments, audit_logs

## Roles
- DIRECTOR: Full access + MFA + user management + audit + security settings
- RECEPTION: Billing workflow, patient management, invoices, change own password

## Default Credentials (force change on first login)
- Director: azamat7377 / direktor7377
- Reception: magnus123 / magnus123

## Auth Endpoints
- POST /api/auth/login - Login with optional TOTP code
- POST /api/auth/change-password - Change own password
- POST /api/auth/force-reset - Director: force reset user password
- GET /api/auth/login-history - Director: view login history
- POST /api/auth/totp/setup - Director: setup MFA
- POST /api/auth/totp/verify - Director: verify and enable MFA
- POST /api/auth/totp/disable - Director: disable MFA

## Tech Stack
- NestJS 10 + TypeScript (backend)
- Next.js 14 + React 18 (frontend)
- PostgreSQL + Prisma ORM
- Redis 7 (session cache, rate limiting)
- JWT + Passport (auth)
- bcrypt (password hashing, 12 rounds)
- otplib (TOTP/MFA)
- @nestjs/throttler (rate limiting)

## Running Locally
- Backend: port 3001 (NestJS)
- Frontend: port 5000 (Next.js dev server)
- Start script: `bash start.sh`

## On-Prem Deployment (Windows 11 Pro)
See deploy/DEPLOYMENT.md for complete guide including:
- Static IP setup (192.168.1.10)
- Windows Firewall configuration
- Docker deployment
- Daily/weekly backup setup
- Optional Cloudflare Tunnel for remote access
- Security hardening checklist
