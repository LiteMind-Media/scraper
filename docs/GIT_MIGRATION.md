# GitHub Migration Workflow

Yes — you can push this project to GitHub and pull it on the new VM. This guide covers the exact steps, plus considerations for secrets and third-party code.

## Prereqs

- A GitHub account and an empty repo (e.g., `github.com/<you>/live-sports-calculator`)
- SSH key or GitHub token configured on both machines

## On the current server (push)

Initialize the repository (if not already) and push to GitHub:

```bash
cd /var/www/nextjs

# If not a git repo yet
git init

git add .
# .gitignore already excludes node_modules, .next, .env*, etc.
# Review `git status` to ensure no secrets or large artifacts are staged

git commit -m "Initial commit: project migration"

git branch -M main

git remote add origin git@github.com:<your-username>/<your-repo>.git
# or https: https://github.com/<your-username>/<your-repo>.git

git push -u origin main
```

If you see very large files (videos, datasets), consider Git LFS:

```bash
# optional
sudo apt-get install -y git-lfs
git lfs install
# Example:
# git lfs track "public/**/*.mp4"
# echo "public/**/*.mp4" >> .gitattributes
```

## On the new VM (pull)

Clone and run setup:

```bash
# Prepare the VM (Node 18, PM2, Python, optional Docker)
cd /var/www/nextjs
./scripts/vm_setup.sh

# Clone into /var/www (or preferred path)
cd /var/www
rm -rf nextjs

git clone git@github.com:<your-username>/<your-repo>.git nextjs
# or https: https://github.com/<your-username>/<your-repo>.git

cd nextjs
npm install
npm run build

# Python venv + NBA service
python3 -m venv .venv
. .venv/bin/activate
pip install -r integrations/nba_py_service/requirements.txt

# Start services
pm2 start ecosystem.config.js
pm2 save

# Optionally start NBA FastAPI via systemd (see MIGRATION.md)
```

## Environment & Secrets

- `.gitignore` already excludes `.env*`. Do NOT commit secrets.
- Provide env values on the new VM via PM2 `ecosystem.config.js` or a `.env.local` in production if you mount it separately.
- See [ENV.md](ENV.md) for variables:
  - `SCRAPER_PROVIDER` (proxy | balldontlie | demo)
  - `SCRAPER_API_BASE` (if proxy)
  - `NODE_ENV=production`

## Third-party code

The repo includes open-source integrations under `integrations/*` and `basketballscraper/external/*` with their LICENSE files. Ensure your usage and redistribution comply with their licenses. Keeping their LICENSE files in your repo is required.

## Validate

Run quick checks after pulling:

```bash
./scripts/health_check.sh
pm2 status
```

Open:
- App: http://<vm>:3000
- NBA FastAPI: http://127.0.0.1:5001/scoreboard

## Optional: CI/CD

- You can add GitHub Actions to build/test on push.
- For deployment, consider SSH-based scripts or a CI runner on the VM.
