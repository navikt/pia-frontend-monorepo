FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:e414d016afc8aa2f6de9dca47c23bc84c79a1940c03a22a24454dad99c4dda84
WORKDIR /app

ENV PORT=3000 \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./apps/fia-arbeidsgiver-frontend/.next/static

EXPOSE 3000

CMD ["apps/fia-arbeidsgiver-frontend/server.js"]
