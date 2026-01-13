# Environment Variables

Configure via PM2 `ecosystem.config.js` or shell environment. App Router server code uses `process.env.*` and client code must use `NEXT_PUBLIC_*`.

## Core

- `NODE_ENV`: `production` in prod (also controls Electron dev/prod behavior)
- `PORT`: Optional Next.js port (defaults to 3000)

## Scraper Proxy

Controls `/api/scraper/*` behavior:

- `SCRAPER_PROVIDER`: `auto` (default), `proxy`, `balldontlie`, or `demo`
  - `demo`: returns static demo data
  - `balldontlie`: uses the public Balldontlie API
  - `proxy`: forwards to `SCRAPER_API_BASE`
  - `auto`: if `SCRAPER_API_BASE` exists use proxy, else demo
- `SCRAPER_API_BASE`: Base URL of upstream scraper API (e.g., `http://127.0.0.1:8100`)

## Client-side flags

- `NEXT_PUBLIC_DUMMY`: if set, some UI parts will hide upstream details (used in `src/app/basketball/scanner/page.jsx`)

## Integrations

- NBA FastAPI service is expected at `http://127.0.0.1:5001` by `/api/live/*` routes. Adjust code or set an env to parameterize if you change the host/port.
- `NCAA_HEADER_KEY`: Optional key in `integrations/ncaa_api` to protect endpoints (uncomment env in `docker-compose.yml`).
