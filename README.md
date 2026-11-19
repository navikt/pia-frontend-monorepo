# Team Pia frontend-monorepo

Dette repoet samler frontendene til Team Pia i ett pnpm-workspace. Hver app har sin egen README med oppsett og kjøring:

- [Fia arbeidsgiver](apps/fia-arbeidsgiver-frontend/README.md)
- [Lydia rådgiver](apps/lydia-radgiver-frontend/README.md)
- [Min IA](apps/min-ia/readme.md)

## Felles oppsett

### pnpm og Node.js

Installer pnpm først, og la pnpm administrere Node.js. Du trenger ikke installere Node.js eller npm på forhånd. Hvis du allerede har et fungerende oppsett med Node.js 26 eller nyere, kan du beholde det.

Kjør [pnpm sitt offisielle installasjonsscript](https://pnpm.io/installation) utenfor repoet. Kommandoen laster ned og kjører kode fra pnpm på maskinen din:

```bash
cd ~
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

Åpne en ny terminal slik at endringene i `PATH` blir aktive. Installer deretter Node.js LTS med [pnpm runtime](https://pnpm.io/cli/runtime), fortsatt utenfor repoet:

```bash
cd ~
pnpm runtime set node lts -g
command -v pnpm
command -v node
node --version
```

Node.js må være versjon 26 eller nyere. `lts` velger gjeldende LTS-versjon. På macOS kan kommandoene ligge under `~/Library/pnpm/bin/`. Kontroller at `command -v` peker på installasjonen du vil bruke, særlig hvis du har eldre installasjoner i `PATH`.

Den globale pnpm-installasjonen kan være versjon 12. Inne i repoet velger pnpm som standard automatisk versjonen angitt i `packageManager` i [package.json](package.json), nå 11.13.1. Dette endrer ikke den globale installasjonen. Se [pnpm sin dokumentasjon om versjonsvalg](https://pnpm.io/settings/cli#pmonfail).

### GitHub Packages

Appene bruker `@navikt`-pakker fra GitHub Packages. Lag et personlig GitHub-token med `read:packages`, og autoriser det for `navikt` under **Configure SSO**. Legg denne linjen i din lokale `~/.npmrc`, og erstatt plassholderen med tokenet:

```ini
//npm.pkg.github.com/:_authToken=<ditt-token>
```

Behold eventuelle andre innstillinger i filen. Ikke legg tokenet i repoets `.npmrc`, shellhistorikken eller Git. Lokal `pnpm install` leser autentiseringen fra `~/.npmrc`.

### Installer avhengigheter

Fra monorepoets rot, installer avhengighetene én gang for hele workspacet, ikke separat i hver app:

```bash
pnpm --version
pnpm install --frozen-lockfile
```

Roten har én `pnpm-lock.yaml` og ett `pnpm-workspace.yaml` for alle appene.

## Containeroppsett på macOS

Fia arbeidsgiver og Lydia bruker Docker Compose ved vanlig lokal oppstart. Velg enten Docker Desktop eller Colima. Min IA kjører med `pnpm dev` uten Docker og trenger ikke dette oppsettet.

### Docker Desktop

Installer og start [Docker Desktop for Mac](https://docs.docker.com/desktop/setup/install/mac-install/). Docker Desktop inkluderer Docker CLI, Compose og Buildx. Du trenger ikke installere disse med Homebrew eller opprette plugin-lenker.

Når Docker Desktop er startet, kontroller at Docker og Compose er tilgjengelige:

```bash
docker info
docker compose version
```

For Lydia, kontroller også `docker buildx version`. Compose må være versjon 2.24.4 eller nyere.

Hvis du tidligere har brukt Colima, kontroller `docker context ls`. Docker Desktop bruker normalt context `desktop-linux`. Velg denne med `docker context use desktop-linux` hvis den finnes og ikke allerede er aktiv.

### Colima

Installer Colima, Docker CLI og Compose med Homebrew:

```bash
brew install colima docker docker-compose
mkdir -p ~/.docker/cli-plugins
ln -s "$(brew --prefix)/lib/docker/cli-plugins/docker-compose" \
  ~/.docker/cli-plugins/docker-compose
docker compose version
```

Lydia krever Compose 2.24.4 eller nyere for override-filen til lokal backend. Hvis en plugin-lenke allerede finnes, sjekk versjonskommandoen før du gjør flere endringer. Ikke erstatt eksisterende Docker-konfigurasjon.

Start Colima hvis den ikke allerede kjører:

```bash
colima start
docker context show
docker info
```

Standardprofilen bruker context `colima`. Hvis en annen context er aktiv, velg den med `docker context use colima`. Du trenger ikke opprette en global lenke til `/var/run/docker.sock`.

### Buildx for Lydia rådgiver

**Buildx er nødvendig for lokal oppstart av `lydia-radgiver-frontend`.** Frackend installerer pakker inne i Docker-bygget. BuildKit monterer din lokale `~/.npmrc` som en secret bare under installasjonssteget, uten å lagre filen i imaget. Buildx gjør denne byggemekanismen tilgjengelig fra Docker CLI.

Docker Desktop inkluderer Buildx. Med Colima installerer du pluginen separat etter Colima-oppsettet over:

```bash
brew install docker-buildx
ln -s "$(brew --prefix)/lib/docker/cli-plugins/docker-buildx" \
  ~/.docker/cli-plugins/docker-buildx
docker buildx version
```

Hvis lenken allerede finnes, kontroller `docker buildx version`. BuildKit brukes automatisk når Buildx er tilgjengelig. Fjern en eventuell `DOCKER_BUILDKIT=0` fra terminalmiljøet eller `~/.zshrc`. Du trenger normalt ikke sette `DOCKER_BUILDKIT=1`.

### Hvordan lokal npmrc håndteres

Lydias Compose-oppsett bruker `${HOME}/.npmrc` som en BuildKit-secret. `server/Dockerfile.dev` monterer filen på `/root/.npmrc` bare under `RUN`-steget som kjører `pnpm install`. Selve secret-mounten lagres ikke i image-lagene. Dockerfile kopierer også repoets `.npmrc`, men det er en annen fil med registry-innstillinger. Den skal ikke inneholde tokens.

Secreten gjøres tilgjengelig for den valgte BuildKit-builderen. Med en lokal builder i Colima eller Docker Desktop skjer dette på utviklerens maskin. En ekstern builder vil motta secreten. Kontroller Docker-context og valgt builder, og unngå at `~/.npmrc` inneholder flere credentials enn bygget trenger.

### Forskjellen mellom lokal utvikling og CI for Lydia

[Lydia-workflowen](.github/workflows/lydia-radgiver-frontend.yaml) bruker verken appens `docker-compose.yaml`, den lokale backend-override-filen, `run.sh` eller `server/Dockerfile.dev`. Compose-oppsettet og `${HOME}/.npmrc`-secreten beskrevet over gjelder lokal utvikling.

CI installerer avhengigheter og bygger appen med pnpm direkte på GitHub Actions-runneren. Autentiseringen skjer med `NODE_AUTH_TOKEN` fra GitHub-secreten `READER_TOKEN`, ikke med utviklerens lokale `~/.npmrc`. Workflowen ekskluderer `.npmrc`-filer fra arkivet med runtime-filer.

Deretter pakker CI resultatet med produksjonens [Dockerfile](apps/lydia-radgiver-frontend/Dockerfile). CI bruker også Buildx til dette image-bygget, men ikke den lokale npmrc-secreten.

## Kjør lokalt

| App | Lokal oppstart | Behov for Buildx |
| --- | --- | --- |
| Lydia rådgiver | Klienten kjører på Mac-en. Frackend bygges i Docker og installerer pakker der. | Ja, for å montere `~/.npmrc` under frackend-bygget. |
| Fia arbeidsgiver | Frontend og mocks kjører på Mac-en. Compose starter ferdige tjeneste-images. | Nei, vanlig lokal oppstart bygger ingen images. |
| Min IA | `pnpm dev` kjører appen på Mac-en uten Docker. | Nei, ikke for denne oppstartsmåten. |

Fia arbeidsgiver og Min IA installerer Nav-pakkene direkte på Mac-en med autentisering fra `~/.npmrc`. De trenger derfor ikke montere filen under et Docker-bygg. Min IA støtter også valgfri Docker-bygging; Buildx kan være aktuelt da. Se [Min IA-README-en](apps/min-ia/readme.md#kjøre-applikasjonen-med-docker).

**Lydia krever også GCP-innlogging og Docker-autentisering for å hente det publiserte backend-imaget.** Se [tilgang til backend-imaget](apps/lydia-radgiver-frontend/README.md#tilgang-til-backend-imaget). `nais auth login` alene er ikke tilstrekkelig for dette oppsettet.

Kjør kommandoene fra monorepoets rot etter engangsoppsettet i appens README:

| App | Kommando |
| --- | --- |
| Fia arbeidsgiver | `cd apps/fia-arbeidsgiver-frontend && ./run.sh` |
| Lydia rådgiver | `cd apps/lydia-radgiver-frontend && ./run.sh` |
| Min IA | `pnpm --filter min-ia dev` |

Fia og Lydia starter lokale avhengigheter med Docker Compose via `run.sh`. For Fia kan du også kjøre `pnpm dev` og `pnpm mocks` i hver sin terminal fra appmappen. Se appenes README-er over for krav til Docker, innlogging og lokalt oppsett.

For Lydia beskriver [kom-i-gang-oppskriften](apps/lydia-radgiver-frontend/README.md#oppsett-for-lydia) PostgreSQL-klienten, tilgang til backend-imaget og lokal navneoppløsning for innlogging. Første oppstart med testdata kjøres med `./run.sh -i` fra appmappen. **`-i` sletter eksisterende lokale databasedata.** Deretter brukes `./run.sh` uten flagg.

Lydia bruker publisert `lydia-api`-image som standard. `./run.sh -l` velger lokal backend fra et `lydia-api`-repo ved siden av monorepoet. Scriptet installerer klient- og serveravhengighetene og bygger Docker-images med cache ved oppstart.

## Fra separate frontend-repoer

Stopp den gamle appens Compose-stack fra den gamle checkouten før du starter samme app fra monorepoet. Bruk `docker-compose down` eller `docker compose down`, avhengig av det gamle oppsettet, **uten `-v`**. Dette stopper tjenestene uten å slette volumes med databasedata.

Bruk monorepoets felles lockfile og installasjonskommandoer. De gamle `client`- og `server`-mappene til Lydia ligger nå under `apps/lydia-radgiver-frontend/`. Hvis du utvikler backend lokalt, skal repoene ligge slik:

```text
arbeidsmappe/
  pia-frontend-monorepo/
  lydia-api/
```

Du trenger ikke klone `lydia-api` hvis du bruker det publiserte imaget.

## Sjekker

Kjør lint, tester og bygg fra roten:

| App | Lint | Tester | Bygg |
| --- | --- | --- | --- |
| Fia arbeidsgiver | `pnpm lint:fia` | `pnpm test:fia` | `pnpm build:fia` |
| Lydia rådgiver | `pnpm lint:lydia` | `pnpm test:lydia` | `pnpm build:lydia` |
| Min IA | `pnpm lint:min-ia` | `pnpm test:min-ia` | `pnpm build:min-ia` |

`pnpm test:changes` tester logikken som velger berørte apper i [Fia-workflowen](.github/workflows/fia-arbeidsgiver-frontend.yaml) og [Lydia-workflowen](.github/workflows/lydia-radgiver-frontend.yaml). Min IA bruker [hovedworkflowen](.github/workflows/min-ia.yaml) og [branch-check-workflowen](.github/workflows/min-ia-branch-check.yaml).

## Lisens

Repoet har [MIT-lisens](LICENSE). Appene beholder sine egne lisensfiler.
