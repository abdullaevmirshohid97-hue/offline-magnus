# Clinic Management System - Phase 1: Core Infrastructure

## Overview
Offline-first clinic management system designed for Windows-based on-prem deployment. Built with NestJS backend, Next.js frontend, PostgreSQL database, and Prisma ORM. Includes Docker + Nginx configs for production deployment on a Director's notebook (192.168.1.10).

## Architecture
```
[LAN Clients] -> [Nginx :80] -> [Next.js Frontend :5000]
                              -> [NestJS Backend :3001] -> [PostgreSQL]
```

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
  - `/src/audit` - Audit log viewer (DIRECTOR only)
  - `/src/dashboard` - Dashboard statistics
  - `/src/health` - Health check endpoint
  - `/src/prisma` - Prisma service (global)
  - `/src/common` - Guards, decorators, interceptors, filters
  - `/prisma/schema.prisma` - Full database schema (14 tables)
  - `/prisma/seed.ts` - Seeds default users, rooms, beds, procedures
- `/frontend` - Next.js 14 app (App Router)
  - Login page with JWT authentication
  - Role-based dashboard (DIRECTOR sees Users + Audit tabs)
  - Patient, Admission, Room, Invoice views
- `/deploy` - Production deployment configs
  - `docker-compose.yml` - Full stack with internal networking
  - `backend.Dockerfile` - Multi-stage NestJS build
  - `frontend.Dockerfile` - Multi-stage Next.js build
  - `nginx/nginx.conf` - Reverse proxy with rate limiting + security headers
  - `.env.example` - Environment variable template

## Database Tables (14 total)
users, patients, rooms, beds, admissions, daily_visits, procedures, procedure_prices, invoices, invoice_items, payments, audit_logs

## Roles
- DIRECTOR: Full access (manage users, view audit logs, manage procedures/rooms)
- RECEPTION: Patient management, admissions, visits, invoices, payments

## Default Credentials
- Director: director@clinic.local / Director@123
- Reception: reception@clinic.local / Reception@123

## Tech Stack
- NestJS 10 + TypeScript (backend)
- Next.js 14 + React 18 (frontend)
- PostgreSQL + Prisma ORM
- JWT + Passport (auth)
- bcrypt (password hashing)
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
