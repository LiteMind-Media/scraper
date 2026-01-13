# Migration Checklist

## Pre-Migration

- Confirm VM specs (CPU/RAM/Disk) and OS
- Ensure SSH access and firewall rules
- Install Node 18, PM2, Python3, and optionally Docker
- Identify environment variables and secrets (see ENV.md)
- Decide deployment mode: PM2 vs Docker
- Validate upstream dependencies (NBA FastAPI on 5001, optional SCRAPER_API_BASE)

## Transfer

- rsync or tarball the project to `/var/www/nextjs`
- Include non-committed files (e.g., `.env.local`)

## Setup

- `npm install && npm run build`
- Create Python venv and install NBA service deps
- Start NBA service (systemd or foreground) on 5001
- Start web app via PM2 or Docker
- Optional: configure Nginx reverse proxy

## Validation

- `curl http://127.0.0.1:3000/api/scraper/health?probe=1`
- `curl http://127.0.0.1:5001/scoreboard`
- Load app in browser
- Review logs: `pm2 logs`, `journalctl -u nba`

## Cutover

- Update DNS/reverse proxy to point to new VM
- Monitor for errors and performance

## Post-Migration

- Set up backups and PM2 resurrection
- Document any host-specific changes
