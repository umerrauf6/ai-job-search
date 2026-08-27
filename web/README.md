# AI Job Search — Web App

A hosted UI on top of the `ai-job-search` Claude Code workflow. See
`/home/umer-rauf/.claude/plans/parsed-launching-wadler.md` for the full architecture plan
and phase breakdown.

**Phase 0** (done): skeleton, auth, read-only dashboard.
**Phase 1** (done): `/scrape`, `/rank`, `/html-report` as real actions via the Claude
Agent SDK, streamed to the browser over SSE. These three are the "autonomous, streamed"
tier from the plan — no propose/commit gate, since none of them touch the tracker
destructively or send anything.
**Phase 2** (done): `/apply`, split into `/api/apply/evaluate` (propose) and
`/api/apply/:flowId/draft` (commit), plus in-browser PDF preview for the drafted CV and
cover letter. The `flowId` seam is the actual security control here, not a UI nicety —
the draft route 404s on any flowId it didn't itself issue via a prior evaluate call, so
there is no code path that drafts and compiles documents without a completed evaluation
first. See the Apply page's implementation and `apply.routes.ts` for the propose/commit
pattern every later propose/commit route (gmail-sync, expand) should follow.
**Phase 3** (done): `/setup` as a web form (Path C / interview-mode only — Path A's
document-folder ingestion with cross-reference conflict resolution is not implemented
yet), `/outcome` as a structured form, and `/reset` following the same propose/commit
shape as `/apply` (preview → typed `RESET` confirmation, checked server-side before the
flow lookup even runs → execute). `/api/setup/detect` and the tracker-reading parts of
`/api/outcome`'s UI are plain file/git reads with no Claude call — same "plain reads, no
Claude" pattern as the Phase 0 dashboard.
**Phase 4 (partial — `/interview` and `/expand` done)**: `/interview`'s prep-pack step
opens a flow that the mock-interview roleplay resumes turn-by-turn (each turn is a fresh
POST resuming the same Agent SDK session — chosen over WebSockets to reuse the existing
propose/commit infrastructure rather than add a new transport). `/expand` follows the
same propose/commit shape as `/apply`/`/reset`, scoped to the `all`/`skip` choice only —
per-group review is a later addition. `/gmail-sync` and `/notion-sync` need real external
OAuth setup (a self-hosted Gmail MCP server; Notion's remote MCP server) that can't be
completed or verified without the user's own external app registration — see PR
discussion for how that's being scoped.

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
# paste both into .env, plus a real ANTHROPIC_API_KEY (required from Phase 1 on -
# the Agent SDK's spawned `claude` subprocess reads it from the inherited
# environment; nothing in this app's own code touches the value directly)
```

Note: the Agent SDK bundles its own `claude` executable (no separate global
`npm install -g @anthropic-ai/claude-code` needed for local dev) and, when run from a
machine that already has an authenticated Claude Code session, may pick that up ahead
of `ANTHROPIC_API_KEY` for the subprocess's own auth resolution - if you see
unexpectedly-successful runs locally without a real key configured, that's why.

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
