# syntax=docker/dockerfile:1
# SysDash as a container. Multi-stage build: three stages, only the last one is shipped.
# Requires output: "standalone" in next.config.mjs.

# ---------- Stage 1: install dependencies ----------
# Fixed version instead of :latest, so the same Dockerfile builds the same image tomorrow.
FROM node:24-alpine AS deps
WORKDIR /app
# Copy ONLY package*.json first: as long as they do not change,
# Docker reuses this layer from the cache (fast rebuilds).
COPY package.json package-lock.json ./
# npm ci installs exactly what the lockfile says. Reproducible.
RUN npm ci

# ---------- Stage 2: build ----------
FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Which commit is built? Passed in from outside (--build-arg GIT_SHA=...) and
# baked in at build time (see next.config.mjs and /api/health).
ARG GIT_SHA=unknown
ENV GIT_SHA=$GIT_SHA \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- Stage 3: runtime (the shipped image) ----------
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# Take only what is needed from the build stage: no source code, no dev tools.
# --chown: the files belong to the user "node" that runs the app.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# SysDash has no public/ folder. If one is added later, enable this line:
# COPY --from=build --chown=node:node /app/public ./public

# Do not run as root (the node image ships the user "node").
USER node
EXPOSE 3000
CMD ["node", "server.js"]

# Secrets (OPENWEATHER_API_KEY, JWT_SECRET, APP_PASSWORD) do NOT belong here.
# They are added at start:  docker run --env-file .env.local -p 3000:3000 sysdash
