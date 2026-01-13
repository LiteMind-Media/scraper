# Backup & Restore

Use these approaches to snapshot and restore the project and its runtime state.

## Code and Configs

- Project root: `/var/www/nextjs`
- Important files:
  - `package.json`, `next.config.js`, `ecosystem.config.js`
  - `Dockerfile` (if using Docker)
  - `integrations/*` services and `requirements.txt`
  - Any `.env*` files (not committed)

### Tarball Snapshot

```bash
sudo tar -C /var/www -czf /root/nextjs-$(date +%F).tar.gz nextjs
```

Restore:

```bash
sudo tar -C /var/www -xzf /root/nextjs-YYYY-MM-DD.tar.gz
```

### rsync

```bash
rsync -avz --delete /var/www/nextjs/ <user>@<vm>:/var/www/nextjs/
```

## PM2 State

```bash
pm2 save           # persist
pm2 resurrect      # restore after reboot
pm2 dump           # explicit state dump to ~/.pm2/dump.pm2
```

## Python venv

Recreate when restoring:

```bash
cd /var/www/nextjs
python3 -m venv .venv
. .venv/bin/activate
pip install -r integrations/nba_py_service/requirements.txt
```

## Docker

- Save image: `docker save live-sports-calculator:latest | gzip > live-sports.tar.gz`
- Load image: `zcat live-sports.tar.gz | docker load`

## Data

- If any local data snapshots exist (e.g. in `src/lib/snapshots.js` or custom folders), include them in backups.
