FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:cfa97d869cdfdf46d19d10181afc5bd15ae82d8c85b7325fa4ae0b9c546d8fce
WORKDIR /app

ENV PORT=3000 \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./apps/fia-arbeidsgiver-frontend/.next/static

EXPOSE 3000

CMD ["apps/fia-arbeidsgiver-frontend/server.js"]
