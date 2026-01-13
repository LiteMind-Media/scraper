# Basketball Scraper

Production-ready scrapers + API for NBA and NCAA basketball data. Provides teams, players, schedules, live scores, season stats, and per-game boxscores, persisted to SQLite with ingestion pipelines and a FastAPI server your Next.js app can consume.

Data sources:
- NBA: `nba_api` (official NBA.com endpoints, MIT)
- NCAA: `ncaa-api` (open-source ElysiaJS proxy for ncaa.com; run locally or use hosted)
- Odds (optional): Stake.com scraper repo present for future read-only odds ingestion

Always respect each site's Terms of Service. Use conservative rate limits and identify requests appropriately.

---

## TL;DR for Next.js Integration

1) Run the scrapers and API locally (or in Docker) and point Next.js to `http://localhost:8000`.

```bash
# System deps (Ubuntu/Debian)
sudo apt update && sudo apt install -y python3-venv python3-pip

# NCAA API (local, recommended)
docker run --rm -p 3000:3000 henrygd/ncaa-api

# Project setup
cd /var/www/basketballscraper
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m basketballscraper.cli init-db

# Seed NBA and backfill example season
python -m basketballscraper.cli scrape --source nba --entity teams
python -m basketballscraper.cli scrape --source nba --entity players
python -m basketballscraper.cli scrape --source nba --entity games --season 2024-25
python -m basketballscraper.cli scrape --source nba --entity team-stats --season 2024-25
python -m basketballscraper.cli scrape --source nba --entity player-stats --season 2024-25

# NCAA today
python -m basketballscraper.cli scrape --source ncaa --entity games
python -m basketballscraper.cli scrape --source ncaa --entity scores

# Start API
python -m basketballscraper.cli serve --host 0.0.0.0 --port 8000
```

2) Call the API from Next.js (example):

```ts
// app/api/teams/route.ts (Next.js 13+ route handler)
import { NextResponse } from 'next/server'

export async function GET() {
  const res = await fetch(process.env.SCRAPER_API_BASE + '/teams?league=NBA', { cache: 'no-store' })
  const data = await res.json()
  return NextResponse.json(data)
}
```

Environment for Next.js:
```
SCRAPER_API_BASE=http://localhost:8000
```

---

## Architecture

- `scrapers/`
  - `nba.py`: Integrates with `nba_api` for teams, players, season game lists, live scores, and boxscores.
  - `ncaa.py`: Calls a running `ncaa-api` service for schools index, scoreboard (live), schedules, and game boxscores.
- `pipeline.py`: Upserts all entities into SQLite with conflict handling.
- `storage.py`: SQLite schema and upsert methods for teams, players, games, live scores, team/player season stats, per-game boxscores, and odds.
- `api/server.py`: FastAPI service exposing clean read APIs for your frontend.
- `cli.py`: Entry point to init DB, scrape data, backfill seasons, and run the API server.

Data flow: Source -> Scraper -> Pipeline -> SQLite -> FastAPI -> Next.js

---

## Prerequisites

- Python 3.10+
- SQLite (bundled)
- For NCAA: Docker (recommended) to run `henrygd/ncaa-api`, or host your own.

Optional (dev):
- `docker` and `docker-compose` for orchestration
- Node/Bun only if you want to build `ncaa-api` from source (not required for Docker)

---

## Configuration

Environment variables (optional, sensible defaults provided):

- `BASKETBALL_DB_PATH`: SQLite file path (default `basketball.db`)
- `BASKETBALL_UA`: User-Agent string for HTTP requests
- `BASKETBALL_TIMEOUT`: Request timeout in seconds (default `20`)
- `BASKETBALL_RETRIES`: Max retries for HTTP (default `3`)
- `NCAA_API_BASE`: Base URL for the `ncaa-api` server (default `http://localhost:3000`)

For Next.js app:
- `SCRAPER_API_BASE`: Base URL for this FastAPI server (e.g., `http://localhost:8000`)

---

## Database Schema

Tables (primary fields only):

- `teams(id, name, league)`
- `players(id, name, team_id, position, league)`
- `games(id, date, home_team_id, away_team_id, league)`
- `live_scores(game_id, home_score, away_score, period)`
- `team_stats(team_id, season, gp, ppg, opp_ppg, ortg, drtg, pace, league)`
- `player_stats(player_id, season, gp, mpg, ppg, rpg, apg, ts_pct, usg_pct, team_id, league)`
- `game_boxscores(game_id, player_id, team_id, minutes, pts, reb, ast, fga, fgm, tpa, tpm, fta, ftm)`
- `odds(game_id, book, market, line, price, captured_at)`

Key notes:
- All IDs stored as text; season as string (e.g., `2024-25`).
- `ON CONFLICT` upserts preserve continuity for periodic runs.

---

## CLI Usage

List commands:
```bash
python -m basketballscraper.cli --help
```

Initialize DB:
```bash
python -m basketballscraper.cli init-db
```

Scrape entities:
```bash
# NBA
python -m basketballscraper.cli scrape --source nba --entity teams
python -m basketballscraper.cli scrape --source nba --entity players
python -m basketballscraper.cli scrape --source nba --entity games --season 2024-25
python -m basketballscraper.cli scrape --source nba --entity scores
python -m basketballscraper.cli scrape --source nba --entity team-stats --season 2024-25
python -m basketballscraper.cli scrape --source nba --entity player-stats --season 2024-25
python -m basketballscraper.cli scrape --source nba --entity boxscores --game-id 0022400001 --game-id 0022400002

# NCAA (requires ncaa-api running)
python -m basketballscraper.cli scrape --source ncaa --entity teams
python -m basketballscraper.cli scrape --source ncaa --entity games
python -m basketballscraper.cli scrape --source ncaa --entity scores
python -m basketballscraper.cli scrape --source ncaa --entity boxscores --game-id 6305900
```

Run API server:
```bash
python -m basketballscraper.cli serve --host 0.0.0.0 --port 8000
```

Backfill strategy:
- Loop over target NBA seasons and call `--entity games`, `team-stats`, and `player-stats`.
- For boxscores, pass game IDs; you can derive IDs from `/games` responses or `LeagueGameFinder` via NBA API.
- NCAA schedules can be iterated month-by-month via the scoreboard/schedule endpoints of `ncaa-api`.

---

## HTTP API (FastAPI)

Base URL: `http://localhost:8000`

Endpoints:
- `GET /health`
- `GET /teams?league=NBA|NCAA`
- `GET /players?league=&team_id=`
- `GET /games?league=&date=YYYY-MM-DD`
- `GET /live-scores?league=`
- `GET /matchups?league=&team_a=&team_b=&limit=50`
- `GET /team-stats?team_id=&season=`
- `GET /player-stats?player_id=&season=`
- `GET /boxscore?game_id=`

Examples:
```bash
curl -s "http://localhost:8000/teams?league=NBA" | jq .
curl -s "http://localhost:8000/games?league=NBA&date=2025-11-01" | jq .
curl -s "http://localhost:8000/matchups?league=NBA&team_a=1610612747&team_b=1610612744" | jq .
curl -s "http://localhost:8000/live-scores?league=NBA" | jq .
curl -s "http://localhost:8000/team-stats?team_id=1610612747&season=2024-25" | jq .
```

---

## Next.js Integration Tips

- Keep `SCRAPER_API_BASE` in env and fetch server-side (route handlers or server components) to avoid CORS complications.
- Cache policy: use `cache: 'no-store'` or `revalidate` windows appropriate for live vs static pages.
- Live views: poll `/live-scores` every 30–60s; for heavier traffic, add a backend scheduler to refresh DB and let Next.js pull from API without hammering sources.
- Head-to-head and charts: query `/matchups`, fetch `/boxscore` per game if needed, and compute aggregates client-side or add server endpoints later for summaries.

Example client-side SWR:
```ts
import useSWR from 'swr'
const fetcher = (url: string) => fetch(url).then(r => r.json())
const { data } = useSWR(process.env.NEXT_PUBLIC_SCRAPER_API_BASE + '/live-scores?league=NBA', fetcher, { refreshInterval: 30000 })
```

---

## NCAA API Service

Run locally with Docker:
```bash
docker run --rm -p 3000:3000 henrygd/ncaa-api
```
Set base URL for our scraper if different:
```bash
export NCAA_API_BASE=http://localhost:3000
```

The public demo has a 5 RPS/IP limit; local/hosted instance is recommended for reliability.

---

## Odds (Optional)

An `odds` table exists for future integration. If you choose to ingest Stake.com odds:
- Implement a small adapter that reads odds from the Stake tool and inserts rows via `Pipeline.ingest_odds`.
- Map book markets to our `game_id` using team name normalization and start times.
- We do not implement any autobetting or CAPTCHA bypass here.

---

## Deployment

- API: `uvicorn basketballscraper.api.server:app --host 0.0.0.0 --port 8000`
- Consider a process manager (systemd/PM2/docker) and a scheduler/cron for periodic `scores` scrapes.
- Persist the SQLite DB file on a durable volume.

---

## Testing

Run tests:
```bash
PYTHONPATH=src pytest -q
```

Add more tests around scrapers as you integrate your target seasons and endpoints.

---

## Troubleshooting

- Missing pip/venv: `sudo apt install -y python3-venv python3-pip`
- NCAA API not reachable: ensure Docker container is running and `NCAA_API_BASE` points to it.
- NBA throttling: `nba_api` handles headers and retries; if needed, slow down cadence and add backoff.
- Date formats: `games.date` stored ISO; filter via `?date=YYYY-MM-DD`.

---

## License & Terms

- This project is open-ended; verify licenses of integrated repos (`nba_api` MIT, `ncaa-api` OSS). Respect NBA.com and NCAA.com Terms of Use.

