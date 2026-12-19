FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:a2b2bee2c2d47ca24bbd7104385e5b227b0d4b95ec41cbd48042d0226821844e AS runner
WORKDIR /app/apps/lydia-radgiver-frontend/server
COPY --chown=node:node node_modules /app/node_modules
COPY --chown=node:node server/build ./build
COPY --chown=node:node server/package.json ./package.json
COPY --chown=node:node client/dist ./client/dist
ENV NODE_ENV=production
CMD ["/app/apps/lydia-radgiver-frontend/server/build/server.js"]
