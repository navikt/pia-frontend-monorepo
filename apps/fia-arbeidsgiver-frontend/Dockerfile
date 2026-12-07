FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:0335808a01fe8e1a8b5ff7db33a31fc37801d3fb9f95ee760192de84573810fe
WORKDIR /app

ENV PORT=3000 \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./apps/fia-arbeidsgiver-frontend/.next/static

EXPOSE 3000

CMD ["apps/fia-arbeidsgiver-frontend/server.js"]
