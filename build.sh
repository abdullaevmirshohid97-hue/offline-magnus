#!/bin/bash
set -e

WORKSPACE="/home/runner/workspace"

echo "=== Installing backend dependencies ==="
cd "$WORKSPACE/backend"
npm ci

echo "=== Generating Prisma client ==="
npx prisma generate --schema="$WORKSPACE/backend/prisma/schema.prisma"

echo "=== Building backend ==="
npm run build

echo "=== Installing frontend dependencies ==="
cd "$WORKSPACE/frontend"
npm ci

echo "=== Building frontend ==="
npm run build

echo "=== Build complete ==="
