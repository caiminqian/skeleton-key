# Single image, single container (PLAN §2.4.1): one reverse proxy on $PORT
# splits /boo-board/* and /cauldron/* to the two Next.js apps inside.
#   docker build -t skeleton-key .
#   docker run --rm -p 3000:3000 -e PORT=3000 skeleton-key
# Node 20.19.5 (matches .nvmrc) in build and runner stages so the
# better-sqlite3 prebuild binary lines up with the runtime.
# Each app is built with its BASE_PATH baked in; start.sh sets the same
# value at runtime. Local standalone starts are unaffected (BASE_PATH empty).

FROM node:20.19.5-bookworm-slim AS build
WORKDIR /repo

COPY packages/scaffold ./packages/scaffold
COPY apps/boo-board ./apps/boo-board
COPY apps/cauldron ./apps/cauldron
COPY scripts/reverse-proxy.mjs scripts/start.sh ./scripts/
COPY .npmrc ./.npmrc

WORKDIR /repo/apps/boo-board
RUN npm ci --no-audit --no-fund
RUN BASE_PATH=/boo-board npm run build
RUN npm prune --omit=dev

WORKDIR /repo/apps/cauldron
RUN npm ci --no-audit --no-fund
RUN BASE_PATH=/cauldron npm run build
RUN npm prune --omit=dev

FROM node:20.19.5-bookworm-slim AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

WORKDIR /repo
COPY --from=build --chown=node:node /repo/packages/scaffold ./packages/scaffold
COPY --from=build --chown=node:node /repo/apps/boo-board ./apps/boo-board
COPY --from=build --chown=node:node /repo/apps/cauldron ./apps/cauldron
COPY --from=build --chown=node:node /repo/scripts ./scripts
COPY --from=build --chown=node:node /repo/.npmrc ./.npmrc
RUN mkdir -p /repo/apps/boo-board/data /repo/apps/cauldron/data \
  && chown -R node:node /repo/apps

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/boo-board/healthz').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["bash", "scripts/start.sh"]
