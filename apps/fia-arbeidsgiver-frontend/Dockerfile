FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:d49a532b570885b25daad8313e773f44bac5511a2ee12db6bccc5016450d96be
WORKDIR /app

ENV PORT=3000 \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./apps/fia-arbeidsgiver-frontend/.next/static

EXPOSE 3000

CMD ["apps/fia-arbeidsgiver-frontend/server.js"]
