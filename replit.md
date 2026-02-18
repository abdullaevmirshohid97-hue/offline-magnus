# Clinic Management System - Phase 2: Application Layer

## Overview
Offline-first clinic management system designed for Windows-based on-prem deployment. Built with NestJS backend, Next.js frontend, PostgreSQL database, and Prisma ORM. Includes Docker + Nginx configs for production deployment on a Director's notebook (192.168.1.10).

## Architecture
```
[LAN Clients] -> [Nginx :80] -> [Next.js Frontend :5000]
                              -> [NestJS Backend :3001] -> [PostgreSQL]
```

## Phase 2 Features
- **i18n (UZ/RU/EN)**: Full translation system with no hardcoded text. Backend Accept-Language support with localized error messages.
- **Dark Mode**: CSS variable-based theme system with toggle in navigation bar.
- **Reception Billing Workflow**: Single-screen, max 3-4 clicks. F2 (new), Ctrl+Enter (pay), ESC (cancel). Auto-price loading from procedures. Color-coded statuses.
- **Receipt Printing**: 80mm thermal printer support via CSS @media print. Auto-print after payment.
- **Director Dashboard**: Revenue KPIs (today/week/month), daily procedures, occupancy %, debt summary, top procedures, recent payments. Mobile responsive.
- **Language Switch**: In navigation bar, instant UZ/RU/EN switching.

## Project Structure
- `/backend` - NestJS API server (TypeScript)
  - `/src/auth` - JWT auth with refresh tokens, bcrypt, rate limiting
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
  - `/src/dashboard` - Enhanced dashboard with revenue KPIs, occupancy, debt, top procedures
  - `/src/health` - Health check endpoint
  - `/src/prisma` - Prisma service (global)
  - `/src/common` - Guards, decorators, interceptors, filters, i18n messages
  - `/prisma/schema.prisma` - Full database schema (14 tables)
  - `/prisma/seed.ts` - Seeds default users, rooms, beds, procedures
- `/frontend` - Next.js 14 app (App Router)
  - `/src/app/page.tsx` - Main app with login, navigation, tab views
  - `/src/app/globals.css` - Theme system (light/dark mode)
  - `/src/lib/api.ts` - API client with auth, Accept-Language header
  - `/src/lib/i18n/` - Translation files (en, ru, uz) and context provider
  - `/src/components/BillingWorkflow.tsx` - Reception single-screen billing
  - `/src/components/DirectorDashboard.tsx` - KPI dashboard
  - `/src/components/ReceiptPrint.tsx` - 80mm thermal receipt
- `/deploy` - Production deployment configs

## Database Tables (14 total)
users, patients, rooms, beds, admissions, daily_visits, procedures, procedure_prices, invoices, invoice_items, payments, audit_logs

## Roles
- DIRECTOR: Full access (manage users, view audit logs, manage procedures/rooms, dashboard KPIs)
- RECEPTION: Billing workflow, patient management, invoices

## Default Credentials
- Director: director@clinic.local / Director@123
- Reception: reception@clinic.local / Reception@123

## Tech Stack
- NestJS 10 + TypeScript (backend)
- Next.js 14 + React 18 (frontend)
- PostgreSQL + Prisma ORM
- JWT + Passport (auth)
- bcrypt (password hashing, 12 rounds)
- @nestjs/throttler (rate limiting)

## Running Locally
- Backend: port 3001 (NestJS)
- Frontend: port 5000 (Next.js dev server)
- Start script: `bash start.sh`

## On-Prem Deployment (Windows 11 Pro)
1. Install Docker Desktop
2. Copy project to Director's notebook
3. Copy `deploy/.env.example` to `deploy/.env` and set secure values
4. Run: `cd deploy && docker-compose up -d`
5. Access via http://192.168.1.10 from any LAN machine
