#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
. .venv/bin/activate
export PYTHONPATH="$(pwd)/src"
# Compute NBA season string, e.g., 2025-26 for Jan 2026
year=$(date +%Y)
month=$(date +%m)
if [ "$month" -ge 8 ]; then
  start_year=$year
  end_year=$((year + 1))
else
  start_year=$((year - 1))
  end_year=$year
fi
season=$(printf "%d-%02d" "$start_year" $((end_year % 100)))
cmd=${1:-}
case "$cmd" in
  teams)
    python -m basketballscraper.cli scrape --source nba --entity teams || true ;;
  players)
    python -m basketballscraper.cli scrape --source nba --entity players || true ;;
  games)
    python -m basketballscraper.cli scrape --source nba --entity games || true ;;
  scores)
    python -m basketballscraper.cli scrape --source nba --entity scores || true ;;
  team_stats)
    python -m basketballscraper.cli scrape --source nba --entity team-stats --season "$season" || true ;;
  player_stats)
    python -m basketballscraper.cli scrape --source nba --entity player-stats --season "$season" || true ;;
  *)
    echo "Usage: $0 {teams|players|games|scores|team_stats|player_stats}" >&2
    exit 2 ;;
 esac
