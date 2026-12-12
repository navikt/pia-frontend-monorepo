FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:586fa3a3b7e0bcfff309fc9720180c92984cdafde51e0e32e00c5391d580e028 AS runner
WORKDIR /app/apps/lydia-radgiver-frontend/server
COPY --chown=node:node node_modules /app/node_modules
COPY --chown=node:node server/build ./build
COPY --chown=node:node server/package.json ./package.json
COPY --chown=node:node client/dist ./client/dist
ENV NODE_ENV=production
CMD ["/app/apps/lydia-radgiver-frontend/server/build/server.js"]
