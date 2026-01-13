#!/usr/bin/env bash
set -euo pipefail
cd /var/www/nextjs

# Build web app
npm install
npm run build

# Python venv and NBA service deps
python3 -m venv .venv || true
. .venv/bin/activate
pip install -r integrations/nba_py_service/requirements.txt

# Start NBA service (foreground)
# For production, prefer systemd unit per docs
uvicorn integrations.nba_py_service.app:app --host 127.0.0.1 --port 5001 &
NBA_PID=$!

echo "NBA service started with PID $NBA_PID"

# Start web app with PM2
pm2 start ecosystem.config.js
pm2 save

pm2 status
