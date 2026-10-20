FROM node:26-slim AS builder
WORKDIR /app
RUN npm install -g pnpm@11.13.1
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY apps/lydia-radgiver-frontend/server/package.json apps/lydia-radgiver-frontend/server/package.json
COPY apps/lydia-radgiver-frontend/client/package.json apps/lydia-radgiver-frontend/client/package.json
COPY apps/fia-arbeidsgiver-frontend/package.json apps/fia-arbeidsgiver-frontend/package.json
COPY apps/min-ia/package.json apps/min-ia/package.json
RUN pnpm install --frozen-lockfile --prod --filter pia-lydia-server --config.node-linker=hoisted
COPY apps/lydia-radgiver-frontend/server/build apps/lydia-radgiver-frontend/server/build
COPY apps/lydia-radgiver-frontend/client/dist apps/lydia-radgiver-frontend/client/dist

FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim AS runner
WORKDIR /app/apps/lydia-radgiver-frontend/server
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/lydia-radgiver-frontend /app/apps/lydia-radgiver-frontend
COPY --from=builder /app/apps/lydia-radgiver-frontend/client/dist /app/apps/lydia-radgiver-frontend/server/client/dist
ENV NODE_ENV=production
CMD ["/app/apps/lydia-radgiver-frontend/server/build/server.js"]
