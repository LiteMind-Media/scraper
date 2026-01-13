# NBA FastAPI Service

Simple FastAPI wrapper around `nba_api` to expose scoreboard and game detail for the Next.js app.

## Install & Run

1. Create venv and install deps:
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt

2. Start server:
   uvicorn app:app --host 127.0.0.1 --port 5001

Endpoints:
- GET /scoreboard
- GET /game/{game_id}
