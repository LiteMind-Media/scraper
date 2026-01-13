# Migration Guide: Move to a New VM

This guide walks you through migrating the Live Sports Calculator stack from the current server to a new virtual machine (VM). It covers environment prep, code transfer, service setup (Next.js + Python NBA service), deployment options (PM2, Docker), and validation.

## Overview

- App: Next.js 14 (Node 18+), served on port 3000
- Optional services:
  - NBA Live API (FastAPI/uvicorn) on port 5001
  - Scraper upstream API (if using `SCRAPER_PROVIDER=proxy`) at `SCRAPER_API_BASE`
- Process manager: PM2 (ecosystem file present)
- Alternative runtime: Docker (multi-stage Dockerfile)

See also: [Environment Variables](ENV.md), [Services](SERVICES.md), [Checklist](CHECKLIST.md), and [Backup & Restore](BACKUP_RESTORE.md).

## 1) Prepare the New VM

Install baseline tooling. For Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y curl git build-essential python3 python3-venv

# Install Node.js 18 via nvm (recommended)
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh"
nvm install 18
npm i -g pm2

# Optional: Docker (if using container-based deploy)
curl -fsSL https://get.docker.com | sudo bash
sudo usermod -aG docker "$USER"
```

Optional reverse proxy (Nginx):

```bash
sudo apt install -y nginx
```

## 2) Transfer the Project

Choose one method:

- rsync over SSH (recommended for repeatable syncs):

```bash
rsync -avz --delete /var/www/nextjs/ <user>@<vm>:/var/www/nextjs/
```

- Or create a tarball and copy:

```bash
tar -C /var/www -czf nextjs.tar.gz nextjs
scp nextjs.tar.gz <user>@<vm>:/var/www/
ssh <user>@<vm> 'cd /var/www && tar -xzf nextjs.tar.gz && rm nextjs.tar.gz'
```

If there are local-only files (e.g., `.env.local`, data snapshots, or custom scripts), include them.

## 3) Configure Environment

On the new VM, set environment values (PM2 will load `env` from `ecosystem.config.js`). Review [ENV.md](ENV.md) for all options.

Minimal production values:

- `NODE_ENV=production`
- `SCRAPER_PROVIDER=proxy|balldontlie|demo` (choose your mode)
- `SCRAPER_API_BASE=http://127.0.0.1:8100` (only if `proxy` mode; change host/port as needed)

For the NBA FastAPI service integration used by `/api/live/*` routes:

- Ensure the NBA service runs on `http://127.0.0.1:5001`

## 4) Install Dependencies

Node/Next.js:

```bash
cd /var/www/nextjs
npm install
npm run build
```

NBA FastAPI service:

```bash
cd /var/www/nextjs
python3 -m venv .venv
. .venv/bin/activate
pip install -r integrations/nba_py_service/requirements.txt

# Run once to verify (foreground)
uvicorn integrations.nba_py_service.app:app --host 127.0.0.1 --port 5001
```

Optional ncaa-api via Docker Compose:

```bash
cd /var/www/nextjs/integrations/ncaa_api
sudo docker compose up -d
```

## 5) Run Services

### Option A: PM2 (Node runtime)

```bash
cd /var/www/nextjs
pm2 start ecosystem.config.js
pm2 save
pm2 status
```

This runs `npm start` for the Next.js server. Ensure the NBA FastAPI service is also running (via systemd or separate PM2 process).

Systemd unit example for the NBA service:

```
[Unit]
Description=NBA FastAPI Service
After=network.target

[Service]
Type=simple
WorkingDirectory=/var/www/nextjs
Environment="VIRTUAL_ENV=/var/www/nextjs/.venv"
ExecStart=/var/www/nextjs/.venv/bin/uvicorn integrations.nba_py_service.app:app --host 127.0.0.1 --port 5001
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo tee /etc/systemd/system/nba.service >/dev/null <<'EOF'
[Unit]
Description=NBA FastAPI Service
After=network.target

[Service]
Type=simple
WorkingDirectory=/var/www/nextjs
Environment="VIRTUAL_ENV=/var/www/nextjs/.venv"
ExecStart=/var/www/nextjs/.venv/bin/uvicorn integrations.nba_py_service.app:app --host 127.0.0.1 --port 5001
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable nba --now
```

### Option B: Docker

```bash
cd /var/www/nextjs
sudo docker build -t live-sports-calculator:latest .
sudo docker run -d --name live-sports --restart unless-stopped -p 3000:3000 live-sports-calculator:latest
```

If the app depends on local upstreams (`SCRAPER_API_BASE`, NBA FastAPI on 5001), run them separately on the host or in their own containers and network them accordingly.

## 6) Reverse Proxy (optional)

Nginx example to publish on port 80:

```bash
sudo tee /etc/nginx/sites-available/live-sports >/dev/null <<'EOF'
server {
  listen 80;
  server_name _;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
  }
}
EOF
sudo ln -sf /etc/nginx/sites-available/live-sports /etc/nginx/sites-enabled/live-sports
sudo nginx -t && sudo systemctl reload nginx
```

## 7) Validate

Run quick health checks:

```bash
# App health
curl -sS http://127.0.0.1:3000/api/scraper/health?probe=1 | jq .

# NBA service
curl -sS http://127.0.0.1:5001/scoreboard | jq .
```

Then open the site:

- http://<vm>:3000 (or your domain) should load the app.

## 8) Cutover

- Update DNS/records or reverse proxy to point to the new VM.
- Monitor logs for errors:

```bash
pm2 logs --lines 100
journalctl -u nba -f
```

## Notes

- If you do not have an upstream scraper API, set `SCRAPER_PROVIDER=balldontlie` or `demo`.
- The app contains `/api/live/*` routes that expect `http://127.0.0.1:5001` (FastAPI NBA service). Adjust as needed if you host elsewhere.
