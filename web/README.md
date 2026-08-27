# AI Job Search — Web App

A hosted UI on top of the `ai-job-search` Claude Code workflow. See
`/home/umer-rauf/.claude/plans/parsed-launching-wadler.md` for the full architecture plan
and phase breakdown. This is **Phase 0**: skeleton, auth, and a read-only dashboard
(`/api/tracker`, `/api/jobs`) — no Claude calls yet, no writes yet.

Nothing under `cv/`, `cover_letters/`, `.claude/`, `.agents/`, `tools/`, `tests/`, or the
repo root changes because of this app. It reads/writes the same on-disk files
(`job_search_tracker.csv`, `job_scraper/seen_jobs.json`, ...) that the Claude Code CLI
workflow already uses, so both stay interoperable.

## Local development (fastest loop)

Requires Node 20+.

```bash
cd web
npm install
cp .env.example .env
# generate ADMIN_PASSWORD_HASH:
node --experimental-strip-types backend/src/auth/hashPassword.ts "your-password"
# generate IRON_SESSION_PASSWORD:
openssl rand -base64 32
# paste both into .env
```

Run the shared package's watch build once (backend imports its compiled output):

```bash
npm run dev --workspace shared &
npm run dev:backend    # Fastify on :3000
npm run dev:frontend   # Vite on :5173, proxies /api to :3000
```

Open `http://localhost:5173`.

## Docker (closer to production shape)

`docker-compose.dev.yml` builds the same multi-stage `Dockerfile` used for deployment
and bind-mounts the whole repo (so generated files land in your actual working tree,
not a container layer). First run needs an explicit install/build since the bind mount
covers the image's baked-in `node_modules`:

```bash
cd web
cp .env.example .env   # fill in the two secrets as above
docker compose -f docker-compose.dev.yml run --rm web \
  sh -c "cd web && npm install && npm run build && npm start"
```

Subsequent runs: `docker compose -f docker-compose.dev.yml up`.

## Production deployment

See the plan doc's Deployment section: Fly.io (recommended), `debian:bookworm-slim`
base image, spec files baked into the image, generated/personal data on a mounted
persistent volume, secrets injected via the platform's secret store (never a
committed `.env`).
