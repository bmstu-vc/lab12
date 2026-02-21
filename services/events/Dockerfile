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

RUN EVENTS_DATABASE_URL=test bun run --cwd services/events prisma:generate

FROM oven/bun:1.3.10-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/tsconfig.base.json ./tsconfig.base.json
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/services/events ./services/events

WORKDIR /app/services/events
EXPOSE 4002

CMD ["sh", "-c", "bunx prisma migrate deploy && bun src/server.ts"]
