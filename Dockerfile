# syntax=docker/dockerfile:1

FROM node:24-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6 AS node-base
FROM oven/bun:1.5.0@sha256:01967713f1169462f5d7a800801b3371a1061262bb44b9425a9049cee5d8eed8 AS bun

FROM node-base AS dependencies
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN chown node:node /app
COPY --link --from=bun /usr/local/bin/bun /usr/local/bin/bun
USER node
RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=bun.lock,target=bun.lock \
    --mount=type=cache,target=/home/node/.bun/install/cache,uid=1000,gid=1000 \
    bun ci

FROM dependencies AS tests
COPY --link --chown=1000:1000 . .
RUN bun run db:generate
CMD ["bun", "run", "test:coverage"]

FROM dependencies AS browser-dependencies
COPY --link --chown=1000:1000 package.json ./
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
USER root
RUN bun run test:e2e:install && rm -rf /var/lib/apt/lists/*
USER node

FROM browser-dependencies AS e2e
COPY --link --chown=1000:1000 . .
RUN bun run db:generate
CMD ["bun", "run", "test:e2e"]

FROM dependencies AS build
ARG TARGETARCH
COPY --link --chown=1000:1000 . .
RUN bun run db:generate && mkdir .next
RUN --mount=type=cache,id=next-$TARGETARCH,target=/app/.next/cache,uid=1000,gid=1000,sharing=locked \
    NEXT_OUTPUT=standalone bun run build

FROM gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe AS production
WORKDIR /app
LABEL org.opencontainers.image.source="https://github.com/jairoduarteribeiro/finance-manager"
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --link --from=build --chown=65532:65532 /app/.next/standalone ./
COPY --link --from=build --chown=65532:65532 /app/.next/static ./.next/static
COPY --link --from=build /app/public ./public
USER 65532:65532
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
    CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/healthz', { signal: AbortSignal.timeout(2000) }).then(r => { if (!r.ok) process.exitCode = 1 }).catch(() => { process.exitCode = 1 })"]
CMD ["server.js"]
