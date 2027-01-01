FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:cd363ad4d34cbf0038925bd5db8d89011722daf64cbac3b84f39db180517b07b AS runner
WORKDIR /app/apps/lydia-radgiver-frontend/server
COPY --chown=node:node node_modules /app/node_modules
COPY --chown=node:node server/build ./build
COPY --chown=node:node server/package.json ./package.json
COPY --chown=node:node client/dist ./client/dist
ENV NODE_ENV=production
CMD ["/app/apps/lydia-radgiver-frontend/server/build/server.js"]
