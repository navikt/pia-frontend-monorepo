# fia-arbeidsgiver-frontend

Frontend for kartleggingsverktøy

## Forhåndskrav

Følg [felles oppsett i monorepoets README](../../README.md#felles-oppsett) for Node.js, pnpm, GitHub Packages og installasjon av avhengigheter. Bruk Node.js 26 eller nyere og pnpm-versjonen angitt i monorepoets `package.json`.

Start Docker Desktop eller Colima som beskrevet i [containeroppsettet](../../README.md#containeroppsett-på-macos). Vanlig lokal oppstart bruker ferdige images og krever ikke Buildx.

For lokal testinnlogging må `host.docker.internal` også kunne slås opp fra nettleseren på Mac-en. Legg til `127.0.0.1 host.docker.internal` i `/etc/hosts` hvis navnet ikke allerede peker på localhost. Dette krever administratorrettigheter.

`run.sh` bruker kommandoen `docker-compose`. Kontroller at den er tilgjengelig:

```bash
docker info
docker-compose version
```

## Kjør lokalt med run.sh

Etter engangsoppsettet starter du appen fra monorepoets rot slik:

```bash
cd apps/fia-arbeidsgiver-frontend
./run.sh
```

Scriptet starter Compose-tjenestene, frontend og mocks. Frontend og mocks kjører direkte på maskinen, mens blant annet Wonderwall og mock-OAuth-serveren kjører i Docker.

Backend-host må være `localhost:3100` for å bruke de lokale mockene. Hvis dette ikke allerede er satt i ditt lokale miljø, start scriptet med verdien eksplisitt:

```bash
FIA_ARBEIDSGIVER_HOSTNAME=localhost:3100 ./run.sh
```

Verdien skal ikke inneholde `http://`. Ved lokal utvikling peker `instrumentation.ts` automatisk Texas-endepunktene mot mock-serveren på port 3100.

Åpne **http://localhost:2222**, og følg den lokale testinnloggingen. Bruk denne adressen også for vert-lenker, slik at forespørslene går gjennom Wonderwall.

| Tjeneste | Adresse | Oppgave |
| --- | --- | --- |
| Wonderwall | http://localhost:2222 | Inngang til appen med lokal testinnlogging |
| Next.js | http://localhost:3000 | Frontend bak Wonderwall |
| Mocks | http://localhost:3100 | Backend-mocks og Texas-mocks |
| Mock-OAuth-server | http://localhost:6969 | Utsteder tokens til testinnloggingen |

Port 3000 må være ledig. Stopp for eksempel Min IA før du starter Fia.

### Kan appen kjøres uten Docker?

Frontend og mocks kan startes uten Docker, men dette er ikke et komplett oppsett for vert-flyten. Vert-API-ene krever et innkommende token, som Wonderwall sender videre etter testinnlogging. Forespørsler uten token avvises før appen kaller Texas-mockene.

Repoet har ikke en ferdig oppskrift for å kjøre hele vert-flyten uten Docker.

### Alternativ med separate terminaler

Dette gir separate logger og gjør det enklere å stoppe frontend og mocks. Ikke kjør dette samtidig med `run.sh`.

Start innloggingstjenestene fra monorepoets rot:

```bash
docker compose -f apps/fia-arbeidsgiver-frontend/docker-compose.yaml up -d authserver wonderwall
```

Start mocks og frontend i hver sin terminal, begge fra monorepoets rot:

```bash
pnpm --filter fia-arbeidsgiver-frontend mocks
```

```bash
FIA_ARBEIDSGIVER_HOSTNAME=localhost:3100 \
  pnpm --filter fia-arbeidsgiver-frontend dev
```

Åpne fortsatt http://localhost:2222. Stopp frontend og mocks med `Ctrl+C` i hver terminal. Stopp deretter innloggingstjenestene fra monorepoets rot:

```bash
docker compose -f apps/fia-arbeidsgiver-frontend/docker-compose.yaml stop wonderwall authserver
```

`run.sh` starter frontend i bakgrunnen. Hvis en prosess fortsatt kjører etter at du har avsluttet scriptet, må du stoppe den før du starter appen på nytt.

## Feilsøking

| Symptom | Sjekk |
| --- | --- |
| Bare banneret vises, og `/api/<id>/vert/kontekst` gir 401 | Åpne http://localhost:2222 i stedet for port 3000. Kontroller at `authserver` og `wonderwall` kjører. |
| Nettleseren får ikke kontakt med port 2222 | Kontroller at Docker kjører. Bruk `docker compose ps` og eventuelt `docker compose logs authserver wonderwall` fra appmappen. |
| API-kall gir tilkoblingsfeil eller manglende host-konfigurasjon | Kontroller at mocks kjører på port 3100, og start appen med `FIA_ARBEIDSGIVER_HOSTNAME=localhost:3100` som vist over. |
| Port 3000 er opptatt | Stopp appen som bruker porten. Wonderwall videresender til port 3000, så det er ikke nok å starte Next.js på en annen port. |
| `docker-compose: command not found` | Scriptet bruker `docker-compose`, selv om `docker compose` er tilgjengelig. Kontroller Compose-installasjonen, eller bruk oppskriften med separate terminaler. |
| Faro logger `Delivery retries exhausted` | Telemetri blir ikke levert. Dette er separat fra API-enes 401-feil. Kontroller telemetritjenestene i Compose og `FARO_URL` i ditt lokale miljø hvis du trenger telemetri. |

## Testing

- Enhetstester (Jest): `pnpm test`
- E2E-tester (Playwright): `./scripts/e2e.sh`

E2E-testene kjøres i et pinnet Playwright-image (`docker-compose.e2e.yaml`) så rendering matcher CI pikselvis. Skjermbilder lagres per arkitektur i `tests/__snapshots__/<arch>/`.

```shell
./scripts/e2e.sh            # kjør mot amd64-baseline (som CI)
./scripts/e2e.sh --arm      # kjør på native arm64 (raskt på Apple Silicon)
./scripts/e2e.sh --update   # oppdater baseline for gjeldende arkitektur (--all for begge)
```

CI bruker amd64-baseline, så oppdater og commit amd64-bildene når du endrer noe som påvirker utseendet. Testene kjøres også i CI via rotens [Fia-workflow](../../.github/workflows/fia-arbeidsgiver-frontend.yaml).

## Mocks

`pnpm mocks` starter en enkel Express-server (`mocks/server.ts`) på port 3100, som mocker backend-API-et frontend snakker med.

Rutene ligger i `mocks/routes/deltaker` og `mocks/routes/vert`. Hver rute har en `id`, en `url`, en HTTP-`method` og en liste med `variants`. Hver variant har en egen `id` og beskriver et mulig svar (f.eks. `success`, `feil-i-uuid`, `ukjent-spørreundersøkelse`). Som standard returnerer serveren varianten med `id: "success"` for hver rute.

### Admin-side i nettleser

Du kan også bytte variant fra en enkel nettside: [http://localhost:3100/\_\_mock/admin](http://localhost:3100/__mock/admin) viser alle ruter med en nedtrekksmeny for hver, der du kan velge hvilken variant ruten skal returnere.

### Bytte hvilken variant som returneres

Du kan bytte hvilken variant en rute skal returnere mens mock-serveren kjører, uten å restarte den.

List opp alle ruter og se hvilken variant som er aktiv:

```shell
curl http://localhost:3100/__mock/routes
```

Bytt aktiv variant for en rute:

```shell
curl -X PUT http://localhost:3100/__mock/<routeId>/<variantId>
```

For eksempel, for å få `vert-virksomhetsnavn`-ruten til å returnere feilvarianten `feil-i-uuid`:

```shell
curl -X PUT http://localhost:3100/__mock/vert-virksomhetsnavn/feil-i-uuid
```

Bytt tilbake til standardvarianten igjen:

```shell
curl -X PUT http://localhost:3100/__mock/vert-virksomhetsnavn/success
```
