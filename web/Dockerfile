# Build context is the repo root (see docker-compose.dev.yml: `context: ..`).
# Spec files (.claude/, .agents/, tools/, cv/, cover_letters/) are baked in;
# generated/personal data is expected on a mounted volume at /repo in production
# (see plan doc's Deployment section) — this Dockerfile only builds the image.

FROM node:20-bookworm-slim AS shared-build
WORKDIR /repo
COPY web/package.json web/tsconfig.base.json ./web/
COPY web/shared ./web/shared
WORKDIR /repo/web
RUN npm install --workspace shared
RUN npm run build --workspace shared

FROM node:20-bookworm-slim AS frontend-build
WORKDIR /repo
COPY web/package.json web/tsconfig.base.json ./web/
COPY web/frontend ./web/frontend
COPY --from=shared-build /repo/web/shared ./web/shared
WORKDIR /repo/web
RUN npm install --workspace frontend --workspace shared
RUN npm run build --workspace frontend

FROM node:20-bookworm-slim AS backend-build
WORKDIR /repo
COPY web/package.json web/tsconfig.base.json ./web/
COPY web/backend ./web/backend
COPY --from=shared-build /repo/web/shared ./web/shared
WORKDIR /repo/web
RUN npm install --workspace backend --workspace shared
RUN npm run build --workspace backend

FROM debian:bookworm-slim AS runtime

# Known-good package set (mirrors .github/workflows CI's latex-smoke job).
RUN apt-get update && apt-get install -y --no-install-recommends \
    texlive-luatex texlive-latex-extra texlive-xetex \
    texlive-fonts-extra texlive-fonts-recommended \
    poppler-utils python3 python3-pip \
    curl ca-certificates unzip git \
  && pip install --break-system-packages --no-cache-dir pypdf \
  && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
  && apt-get install -y --no-install-recommends nodejs \
  && rm -rf /var/lib/apt/lists/*
# No separate `claude` CLI install here: @anthropic-ai/claude-agent-sdk (a
# web/backend dependency, installed below) bundles its own executable.

# Bun, for the six job-portal CLIs under .agents/skills/*/cli.
ENV BUN_INSTALL=/usr/local/bun
RUN curl -fsSL https://bun.sh/install | bash
ENV PATH="${BUN_INSTALL}/bin:${PATH}"

WORKDIR /repo

# Spec + code (image-baked, immutable per release).
COPY .claude ./.claude
COPY .agents ./.agents
COPY tools ./tools
COPY cv ./cv
COPY cover_letters ./cover_letters
COPY templates ./templates
COPY CLAUDE.md SECURITY.md ./

# Portal-search CLI deps, installed at build time (no network dependency per request).
RUN for tool in jobbank-search jobdanmark-search jobindex-search jobnet-search linkedin-search freehire-search; do \
      (cd .agents/skills/$tool/cli && bun install); \
    done

COPY --from=backend-build /repo/web/backend/dist ./web/backend/dist
COPY --from=backend-build /repo/web/backend/node_modules ./web/backend/node_modules
COPY --from=backend-build /repo/web/backend/package.json ./web/backend/package.json
COPY --from=shared-build /repo/web/shared/dist ./web/shared/dist
COPY --from=shared-build /repo/web/shared/package.json ./web/shared/package.json
COPY --from=frontend-build /repo/web/frontend/dist ./web/frontend/dist

ENV NODE_ENV=production
ENV REPO_ROOT=/repo
EXPOSE 3000

CMD ["node", "web/backend/dist/index.js"]
