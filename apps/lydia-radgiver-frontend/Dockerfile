FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:56e4148d2acdf59c42c83f0a4ad52a6835dc0928dda37a325f65b6324b1fbf4c AS runner
WORKDIR /app/apps/lydia-radgiver-frontend/server
COPY --chown=node:node node_modules /app/node_modules
COPY --chown=node:node server/build ./build
COPY --chown=node:node server/package.json ./package.json
COPY --chown=node:node client/dist ./client/dist
ENV NODE_ENV=production
CMD ["/app/apps/lydia-radgiver-frontend/server/build/server.js"]
