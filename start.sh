#!/bin/bash

cd /home/runner/workspace/backend && node dist/src/main &
BACKEND_PID=$!

sleep 2

cd /home/runner/workspace/frontend && npx next dev -p 5000 -H 0.0.0.0 &
FRONTEND_PID=$!

wait $BACKEND_PID $FRONTEND_PID
