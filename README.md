# Live Sports Calculator (Next.js)

This is a minimal Next.js app to run the live Over/Under preview calculator locally on macOS or Windows.

Run it in three ways:

- Local dev (Node/npm)
- Production build (Node-only runtime)
- Docker (no local Node/npm installed)

## Prerequisites

- Node.js 18+ (Apple Silicon and Windows supported)
- npm

## Install and run (local dev)

```bash
# Install dependencies
npm install

# Start dev server
Run it in two ways:
 - Local dev (Node/npm)
 - Production build (Node-only runtime)
Open http://localhost:3000 in your browser.

## Production build

```bash
# Build optimized production bundle
npm run build

# Start the production server
npm run start
```
## Host on a virtual server

On your VM (Ubuntu/Debian/Windows Server/macOS):

```bash
# Install Node.js 18+
# Clone or copy the project files
npm install
npm run build
npm run start # serve on port 3000
```

Optionally run behind a reverse proxy (Nginx) and a process manager (PM2) for uptime.
```

npm run electron:start
```

Package installers (creates .exe/.dmg):

```bash
npm run build
npm run electron:pack
```

Notes:

- First run may wait ~1–2 seconds while the server boots before the window appears.
- The Electron main process is in `electron/main.js`.
- You can change the window size or icon in `main.js`.

## Static export caveat

- `next export` can produce static files, but it's limited and not compatible with many App Router features.
- This app uses dynamic behavior better served by the Node server (`next start`). Prefer production build or Docker.

## Project notes

- App Router using `src/app`.
- Tailwind CSS is configured via `tailwind.config.js` and `src/app/globals.css`.
- UI stubs are provided in `src/components/ui` for Button, Input, Label, Select, and Card.
- The calculator component lives in `src/live_o_u_preview_basketball.jsx` and is rendered by `src/app/page.jsx`.

## Next steps

- Replace UI stubs with shadcn/ui or your preferred component library.
- Customize styling and add routes.

## Troubleshooting

- Windows: Use PowerShell or Git Bash; ensure Node 18+ installed. If port 3000 is in use, set `PORT=3001` before `npm run start`.
- macOS: If you hit permissions issues, avoid `sudo` and check that Node/npm were installed via nvm or Homebrew.
- Docker: If build times out, increase resources in Docker Desktop or run `docker build --no-cache`.
