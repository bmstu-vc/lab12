# syntax=docker/dockerfile:1.7

FROM oven/bun:1.3.10-alpine AS deps
WORKDIR /app

COPY package.json bun.lock tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY services/users/package.json services/users/package.json
COPY services/events/package.json services/events/package.json

RUN --mount=type=cache,target=/root/.bun/install/cache,sharing=locked bun install --frozen-lockfile

FROM deps AS builder
WORKDIR /app
COPY . .

ARG VITE_USERS_TRPC_URL=/users-api/trpc
ARG VITE_EVENTS_TRPC_URL=/events-api/trpc

ENV VITE_USERS_TRPC_URL=${VITE_USERS_TRPC_URL}
ENV VITE_EVENTS_TRPC_URL=${VITE_EVENTS_TRPC_URL}

RUN bun run --cwd apps/web build

FROM nginx:1.27-alpine AS runner

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
