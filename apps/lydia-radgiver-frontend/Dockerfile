FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:4774b78d041e2593c4e47470223961bc88e8045f1514151635001ce69042e3f6 AS runner
WORKDIR /app/apps/lydia-radgiver-frontend/server
COPY --chown=node:node node_modules /app/node_modules
COPY --chown=node:node server/build ./build
COPY --chown=node:node server/package.json ./package.json
COPY --chown=node:node client/dist ./client/dist
ENV NODE_ENV=production
CMD ["/app/apps/lydia-radgiver-frontend/server/build/server.js"]
