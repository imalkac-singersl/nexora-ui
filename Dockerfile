# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

FROM base AS deps
# Tolerate slow or flaky links to the npm registry: pnpm's defaults (60s timeout,
# 16 parallel downloads) abort large tarballs such as next/typescript when the
# connection is slow. Override per build with --build-arg.
ARG PNPM_FETCH_TIMEOUT=300000
ARG PNPM_NETWORK_CONCURRENCY=4
ARG PNPM_FETCH_RETRIES=6
ENV pnpm_config_fetch_timeout=$PNPM_FETCH_TIMEOUT \
    pnpm_config_network_concurrency=$PNPM_NETWORK_CONCURRENCY \
    pnpm_config_fetch_retries=$PNPM_FETCH_RETRIES
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

FROM base AS build
# Inlined into the browser bundle, so it must be known at build time.
ARG NEXT_PUBLIC_NEXORA_API_URL=http://localhost:8000/api
ENV NEXT_PUBLIC_NEXORA_API_URL=$NEXT_PUBLIC_NEXORA_API_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
