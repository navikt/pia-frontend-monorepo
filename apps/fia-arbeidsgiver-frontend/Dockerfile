FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:cd363ad4d34cbf0038925bd5db8d89011722daf64cbac3b84f39db180517b07b
WORKDIR /app

ENV PORT=3000 \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./apps/fia-arbeidsgiver-frontend/.next/static

EXPOSE 3000

CMD ["apps/fia-arbeidsgiver-frontend/server.js"]
