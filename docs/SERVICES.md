# Services

This app can run standalone or alongside helper services. Below are the typical components and how to run them.

## Next.js App (Web)

- Port: 3000
- Start (PM2): `pm2 start ecosystem.config.js`
- Start (Node): `npm run start`
- Start (Docker): build and run the image from `Dockerfile`

## NBA FastAPI Service

- Path: `integrations/nba_py_service/app.py`
- Port: 5001
- Install deps: `pip install -r integrations/nba_py_service/requirements.txt`
- Run dev: `uvicorn integrations.nba_py_service.app:app --host 127.0.0.1 --port 5001 --reload`
- Run prod (systemd): see unit in [MIGRATION.md](MIGRATION.md)

Used by:

- `src/app/api/live/scoreboard/route.js`
- `src/app/api/live/game/[id]/route.js`

## Scraper Upstream API (Optional)

If you set `SCRAPER_PROVIDER=proxy` and provide `SCRAPER_API_BASE`, the app proxies `/api/scraper/*` to the upstream. Otherwise you can use `balldontlie` or `demo` modes without upstream.

## NCAA API (Optional)

- Path: `integrations/ncaa_api` (Docker-based)
- Compose: `docker-compose.yml` maps port `3000:3000`

## Electron (Optional)

Desktop wrapper around the Next.js server (local-only).

- Main: `electron/main.js`
- Starts an internal Next.js server then opens a desktop window.
