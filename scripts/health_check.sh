#!/usr/bin/env bash
set -euo pipefail

echo "App health:"
curl -sS http://127.0.0.1:3000/api/scraper/health?probe=1 | jq . || true

echo "NBA scoreboard:"
curl -sS http://127.0.0.1:5001/scoreboard | jq . || true
