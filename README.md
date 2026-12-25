# Rached Ghannouchi Archive — Local Foundation and Read API

A local React 18 + Vite frontend and Node.js + Express API for the eight routes in `docs/cahier_charge.md`. The backend connects server-side to MongoDB Atlas database `ghannouchi` and serves reviewed public fields from its archive collections. MongoDB access stays in the backend; test-only fixtures are never wired into the running server.

## Requirements

Node.js 20+ and npm. The frontend uses React, React Router, and Vite; the API uses Express, dotenv, and the official MongoDB driver. No external font/CDN is required by the interface.

## Run locally

Open two PowerShell terminals at the project root. In the first:

```powershell
cd backend
npm.cmd install
npm.cmd run db:check
npm.cmd start
```

In the second:

```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173`. The API listens on `http://localhost:3001`; its readiness endpoint is `http://localhost:3001/api/v1/health`.

`CORS_ALLOWED_ORIGINS` defaults to the exact local Vite origin `http://localhost:5173`; set a comma-separated list of exact origins for other local setups. Wildcard origins are rejected. `VITE_API_BASE_URL` is public configuration only and must never contain credentials or a database URI.

## Checks

```powershell
cd backend
npm.cmd test
```

```powershell
cd frontend
npm.cmd test
npm.cmd run build
```

Backend public records are projected through per-type allowlists. Do not restore automatic source-field passthrough; review schema additions against the current reader interface and API contract first.

The API uses `MONGODB_READ_URI` from `backend/.env`; set it to an Atlas user with read-only access to `ghannouchi`. `npm.cmd run db:check` uses this read-only setting and prints collection names only. Manual import tools load `MONGODB_WRITE_URI` separately from `backend/.env.operator`; copy `backend/.env.operator.example` to that ignored local filename and set a separate Atlas user with `readWrite` access. The API server does not load the operator file. Keep both values private and never put either in frontend variables. See `docs/atlas-inventory.md` for the observed collections and page mappings.

The backend suite checks route registration, pagination/query validation, configured-store response behavior, and explicit unavailable-data handling. Run `node scripts/inventory-content.mjs` from the project root for a repeatable local source and image inventory. See `docs/content-inventory.md` and `docs/content-mapping.md` for source observations and proposed mappings.

## Remaining verification limits

The Atlas inventory is a point-in-time record from the earlier read-only inspection. This local security change does not connect to Atlas. Browser click-through and deployment headers still require verification in the selected hosting environment. See `tasks.md` and `docs/phase6-acceptance-report.md` for other release gates.

The API starts only after a successful Atlas ping. The health endpoint then reports application readiness. Configure `TRUST_PROXY_IPS` only with the exact reverse proxy IP addresses or CIDR ranges that connect to the API; leave it empty for direct/local access. The general API limit is 300 requests per client IP per 15 minutes, and search is limited to 120 per client IP per 15 minutes. The in-memory limiter is per API process.

The article import defaults to a read-only preview and requires `--apply --confirm-host=<MongoDB-host>` for writes. The video import also previews by default and requires the same explicit confirmation for apply or rollback. Video apply upserts only source IDs, updates existing rows only when `source_file`, `platform`, and `videoId` verify ownership, and never deletes rows absent from the source. A same-ID row without those markers is reported as a conflict and blocks apply. Rollback accepts scoped operation backups only, verifies the current target state, and restores/removes only the recorded IDs; old full snapshots remain archival backups and are not accepted for rollback. Run these tools only from an operator environment with `backend/.env.operator` configured.

For deployment, publish `frontend/dist/` as the static site and package the backend through its `files` allowlist. Do not upload the workspace root; it contains local environment files, backups, archives, and design material. The hosting provider is not selected, so verify its artifact contents and security headers before release.

## Security and scope

Real `.env` files are ignored by Git. Keep database settings server-side; do not put credentials or MongoDB URIs in `VITE_*` variables. The approved routes are `/`, `/biography`, `/books`, `/media`, `/quotes`, `/testimonials`, `/positions`, and `/search`. API route names follow `docs/cahier_charge.md` §5; unverified or missing collections return an unavailable response rather than invented records.
