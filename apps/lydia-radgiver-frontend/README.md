# Lydia rådgiver

Arbeidsverktøy for IA-rådgivere. Klienten kjører på Mac-en, mens Docker Compose kjører Node-serveren (`frackend`), `lydia-api`, Postgres, Kafka, Valkey, WireMock, Wonderwall og en lokal innloggingsserver.

## Innhold

- [Oppsett for Lydia](#oppsett-for-lydia)
- [Første oppstart](#første-oppstart)
- [Daglig bruk](#daglig-bruk)
- [Utvikle mot lokal lydia-api](#utvikle-mot-lokal-lydia-api)
- [Feilsøking](#feilsøking)
- [Historiske feilsøkingsnotater](#historiske-feilsøkingsnotater)

## Oppsett for Lydia

Følg først [fellesoppsettet](../../README.md#felles-oppsett) og [containeroppsettet for Docker Desktop eller Colima](../../README.md#containeroppsett-på-macos) i monorepoets README. **Lydia krever Buildx**, som følger med Docker Desktop eller installeres separat med Colima. Se [Buildx for Lydia rådgiver](../../README.md#buildx-for-lydia-rådgiver).

Sett opp PAT-et i macOS Nøkkelring, funksjonen `with-github-packages` i `.zshrc` og `${NPM_TOKEN}` i `~/.npmrc` som beskrevet under [GitHub Packages](../../README.md#github-packages). Kjør oppstartskommandoene gjennom funksjonen. Den sender tokenet til `run.sh`, og Compose videresender det som en BuildKit-secret under pakkeinstallasjonen. Bash-scriptet trenger ikke hente tokenet fra Nøkkelringen eller laste `.zshrc`.

| Krav | Bruk |
| --- | --- |
| Node.js 26 eller nyere | Kjører klienten og pnpm |
| pnpm fra rotens `packageManager` | Installerer workspace-avhengigheter fra én lockfile |
| Docker Desktop eller Colima med Docker CLI | Kjører containere lokalt |
| Docker Compose 2.24.4 eller nyere | Starter tjenestene og støtter override-filen for lokal backend |
| Docker Buildx | Bygger frackend med en BuildKit-secret |
| GitHub-token med `read:packages` | Henter `@navikt`-pakker fra GitHub Packages |
| Google Cloud CLI (`gcloud`) | Gir tilgang til det publiserte backend-imaget |
| `psql` fra `libpq`, og `curl` | Laster inn testdata når du bruker `-i` |

### Installer PostgreSQL-klienten

Databaseinitialisering med `-i` bruker `psql` på Mac-en. Installer klienten med Homebrew:

```bash
brew install libpq
export PATH="$(brew --prefix libpq)/bin:$PATH"
```

Legg PATH-linjen i `~/.zshrc` hvis `psql` ikke finnes i en ny terminal.

### Tilgang til backend-imaget

Installer [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) hvis `gcloud` mangler. Logg inn og konfigurer Docker for Artifact Registry:

```bash
gcloud auth login
gcloud auth configure-docker europe-north1-docker.pkg.dev
```

Det publiserte backend-imaget er standard. Du trenger ikke klone eller bygge `lydia-api` for dette oppsettet.

Legg til følgende linje i `/etc/hosts` hvis den ikke finnes fra før. Det krever administratorrettigheter:

```text
127.0.0.1 host.docker.internal
```

Dette gjør innloggingsserverens adresse tilgjengelig fra nettleseren på Mac-en.

## Første oppstart

Fra monorepoets rot:

```bash
cd apps/lydia-radgiver-frontend
with-github-packages ./run.sh -i
```

**`-i` sletter appens eksisterende Compose-volumes og laster inn testdata på nytt. Bruk det bare når du vil initialisere eller nullstille den lokale databasen.**

Scriptet sjekker verktøyene, installerer klient- og serveravhengigheter fra monorepoets lockfile, starter tjenestene og kjører klienten. Åpne http://localhost:2222. Bruk fiktive opplysninger i den lokale innloggingsdialogen.

## Daglig bruk

Fra `apps/lydia-radgiver-frontend`:

```bash
with-github-packages ./run.sh
```

Oppstarten bruker `docker compose up -d --build`. Images bygges med cache, slik at endringer i Dockerfile og avhengigheter blir med uten separat `docker compose build frackend`. Databasen beholdes.

| Flagg | Handling |
| --- | --- |
| `-h` | Vis hjelp uten å starte tjenester |
| `-l` | Bygg og bruk lokal `lydia-api` |
| `-f` | Hent publiserte tjeneste-images på nytt og oppdater baseimages for lokale bygg |
| `-i` | Slett lokale Compose-volumes og last inn testdata på nytt |

Flagg kan kombineres. `with-github-packages ./run.sh -lf` oppdaterer images og bruker lokal backend. `with-github-packages ./run.sh -il` initialiserer databasen og bruker lokal backend, **og sletter eksisterende lokale data**.

Stopp klienten med `Ctrl+C`. Containerne fortsetter å kjøre. Stopp dem ved behov uten å slette databasen:

```bash
docker compose stop
```

Se status og logger fra samme mappe:

```bash
docker compose ps
docker compose logs --tail=100 backend frackend
```

## Utvikle mot lokal lydia-api

Repoene må ligge ved siden av hverandre:

```text
arbeidsmappe/
  pia-frontend-monorepo/
  lydia-api/
```

Bygg Kotlin-backenden fra `lydia-api`. Se [backendens README](https://github.com/navikt/lydia-api#readme) for Java-krav og oppsett:

```bash
./gradlew clean installDist
```

Gå deretter til `pia-frontend-monorepo/apps/lydia-radgiver-frontend` og kjør:

```bash
with-github-packages ./run.sh -l
```

Flagget laster `docker-compose.local-backend.yaml` i tillegg til hovedfilen. Det bygger fra `../../../lydia-api`, uten å endre hovedfilen eller tagge det publiserte imaget. Kjør Gradle-steget igjen etter backend-endringer, og start med `with-github-packages ./run.sh -l` på nytt. Uten `-l` brukes det publiserte imaget igjen.

## Endre tilgangsnivå ved lokal kjøring
I `docker-compose.yaml`, under `JSON_CONFIG`, ligger det et felt `"groups"`. For å kjøre med lesebruker, bytt ut verdien
i arrayet med `"enlesetilgangGroupId"`. For saksbehandlertilgang, bytt til `"ensaksbehandlerGroupId"`.
Husk å ikke commite endringen din.

### Teste med to ulike tilganger samtidig
Følg stegene under for å teste tilgangskontrollen lokalt med ulike brukerroller, her superbruker og lesebruker.

1. Sett `"groups": ["ensuperbrukerGroupId"]` i `docker-compose.yaml` og start appen med `with-github-packages ./run.sh`. Logg inn som superbruker.
2. Bytt til `"groups": ["enlesetilgangGroupId"]` og en annen fiktiv `NAVident`, for eksempel `"Z654321"`.
3. Stopp `run.sh` med `Ctrl+C` og start det på nytt. Bruk `-l` ved begge oppstartene hvis du kjører lokal `lydia-api`. Ikke bruk `-i` ved omstart hvis du vil beholde de lokale dataene.
4. Åpne [localhost:2222](http://localhost:2222) i et nytt privat nettleservindu for å logge inn som lesebruker. Lukk eventuelle gamle private vinduer først, så du ikke gjenbruker en tidligere innlogging.

## Feilsøking

### GitHub Packages svarer 401

Følg [oppsettet for GitHub Packages](../../README.md#github-packages). Start med `with-github-packages ./run.sh`, kontroller at PAT-et har `read:packages` og SSO-autorisasjon for `navikt`, og at `~/.npmrc` bruker `${NPM_TOKEN}`. Compose sender denne variabelen til Docker-bygget som en secret. Ikke skriv tokenverdier i logger eller del dem i feilmeldinger.

### Buildx mangler eller classic builder støtter ikke secrets

Sjekk `docker buildx version`, og registrer pluginen som beskrevet i [Buildx-oppsettet](../../README.md#buildx-for-lydia-rådgiver). Fjern eventuell `DOCKER_BUILDKIT=0`. Du trenger normalt ikke sette `DOCKER_BUILDKIT=1` i `~/.zshrc`.

### EAI_AGAIN mot registry.npmjs.org

Dette er en DNS-feil, ikke en tokenfeil. Test fra en container:

```bash
docker run --rm node:26-alpine \
  node -e 'require("node:dns").lookup("registry.npmjs.org", console.log)'
```

En IP-adresse med `null` som første verdi betyr at oppslaget lyktes. Hvis oppslaget fortsatt feiler, kan en restart av container-runtime hjelpe. **Restart stopper kjørende containere i den aktuelle runtime-en, også tjenester for andre prosjekter.**

Med Docker Desktop bruker du **Troubleshoot → Restart Docker Desktop**. Med Colima kjører du:

```bash
colima stop
colima start
```

### Oppstart feiler etter overgang fra gammelt repo

Stopp den gamle stacken fra den gamle checkouten med `docker-compose down` eller `docker compose down`, uten `-v`. Sjekk at ingen andre apper bruker portene 2222, 3000, 5173, 5432, 6379, 6969, 8080, 9090 eller 9092–9094. Ikke slett volumes eller andre prosjekters images som første feilsøkingssteg.

## Historiske feilsøkingsnotater

Notatene under er bevart fra det gamle repoet. De inneholder utdaterte Node-versjoner, stier og script-flagg. Bruk oppskriften over for dagens oppsett. **Ikke følg historiske råd om sletting av volumes eller generell Docker-opprydding uten å avklare hvilke data og prosjekter det rammer.**

### Applikasjonen køyrer fint, men etter innlogging får du beskjed om å logge inn på nytt

Dato: 2023-03-23  
Utviklar: Ingrid  
Case:
Frontend og backend køyrer fint. Frontend får opp oAuth. Backend responderer på [localhost:8080/internal/isAlive](http://localhost:8080/internal/isalive). Etter innlogging får du feilmeldingsside med beskjed om "trykk her for å logge inn på nytt".

<details>
<summary>
Feilsøking
</summary>
Sjekk docker logs på frackend
`docker ps`
Kopier CONTAINER ID for lydia-radgiver-frontend-frackend 
`docker logs [CONTAINER ID HERE]`
Sjekk om du får feilmeldingar her.

Fordi ein kan (og i tilfelle docker-imaget for frackend er gamalt)
`docker images`, hent ut id for lydia-radgiver-frontend-frackend
`docker rmi [CONTAINER ID HERE]`
Gjer `/run.sh` på nytt

Etter dette fungerte ting på magisk vis 2023-03-23.

<br>

Andre ting vi prøvde som kanskje/kanskje ikkje hjalp

- installere dependencies i /server
- køyre `pnpm dev` i /server (etter at docker-containarar var stoppa) for å sjå feilmeldinger litt betre
- docker logs

</details>

### `[vite] http proxy error at /innloggetAnsatt` + feilmelding om allokert port

Dato: 2023-06-19  
Utviklar: Ingrid og Thomas  
Case:  
Får til å køyre opp frontend med /run.sh, men etter innlogging i OAuth får vi feilmelding i frontend og i terminalen.

Frontend:

> Noe gikk feil ved innlasting av siden.  
> Du kan prøve å logge inn på nytt ved å trykke på denne lenken.

Terminal:

```bash
10:22:57 AM [vite] http proxy error at /innloggetAnsatt:
Error: connect ECONNREFUSED ::1:3000
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1494:16)
```

Ved ./run.sh fekk Thomas ein ei feilmelding om at ein port allereie var allokkert. Dette er truleg rota til problemet.

<details>
<summary>
Feilsøking
</summary>

- Ta ned alle containarar og volumes: `docker-compose down --remove-orphans -v`
- Fjern dockar-containarar. Ingrid fjerna lydia-api + lydia-radgiver-frontend-frackend, Thomas fjerna alle. Å fjerne alle tek litt lengre tid å køyre opp, men då funka localhost:2222 med ein gong etterpå, hos Ingrid funka ting etter at ho hadde hatt lunsj.
- `./run.sh -i` (eller `./run.sh -cfi` om du vil gjere dei to stega over ein ekstra gong)
- 🎉🎉🎉

</details>

### `[vite] http proxy error at /innloggetAnsatt` (aka "den gongen vi ikkje googla feilmeldinga")

Dato: 2023-06-20  
Utviklar: Ingrid, (Christian og Per-Christian er med på feilsøking)

Case:  
Får til å køyre opp frontend med /run.sh, men etter innlogging i OAuth får vi feilmelding i frontend og i terminalen.

Frontend:

> Noe gikk feil ved innlasting av siden.  
> Du kan prøve å logge inn på nytt ved å trykke på denne lenken.

Terminal:

```bash
10:22:57 AM [vite] http proxy error at /innloggetAnsatt:
Error: connect ECONNREFUSED ::1:3000
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1494:16)
```

Får ikkje feilmeldingar ved køyring av ./run.sh før vi kallar ting frå frontend.

#### Feilen, kort oppsummert:

Frå Node v17 vert ikkje IP-adresser lengre sortert med IPv4 fyrst. Dette gjer at datamaskina ikkje nødvendigvis finn localhost 127.0.0.1 (IPv4) før localhost ::1 (IPv6). Lima, som Colima er bygga på, støttar ikkje IPv6 enno. Det betyr:  
Når Colima får ::1 som localhost klikkar ting.

#### Løysing:

Hardkode `127.0.0.1` som localhost-adresse i `vite.config.ts` i staden for å berre skrive `localhost`.

<details>
<summary>
Feilsøking
</summary>

Vi prøvde mykje greier som vi skildrar lengre nede, men fann til slutt problemet ved å google feilmeldinga frå terminalen.  
Dette er artiklane vi fann som forklarte problemet vårt:

- https://github.com/lima-vm/lima/issues/1330
- https://github.com/nodejs/node/issues/40702

Vi legg med ei oppsummering av ting vi prøvde før vi googla som ikkje fungerte, som ei påminning om å spørje internett før du tenker sjølv i fire timar.

#### Feilsøking som ikkje funka

- Ta ned alle containarar og volumes: `docker-compose down --remove-orphans -v`
- Køyr opp med `docker-compose up` i root og `pnpm dev` i /client for meir gjennomsiktig logging.
- Får feilmeldingar om "proxy error at /innloggetAnsatt". At noko skjer på :3000 tyder på at vi ikkje når frackend.
- (Ein gong rundt her lurer Per-Christian på om IPv6 kan vere problemet, vi burde fylgd dette sporet allereie no.)
- Sjekkar logs på frackend-container: `docker logs [container id]`. Dei er normale (typ 10-ish linjer)
- Sjekkar logs på lydia-api, får masse vanleg ræl.
- Sjekkar isalive på dei ulike portane: http://localhost:3000/internal/isalive (frackend), http://localhost:8080/internal/isalive (backend)

No veit vi:

- wonderwall er oppe (fordi vi får innloggingsprompt og svar på 2222)
- frontend er oppe (fordi vi kan sjå feilmelding i nettlesaren)
- frackend er oppe (isalive 3000)
- backend er oppe (isalive 8080)

Meir feilsøking:

- inspiserar request i Networks i devtools i nettlesar. Får "500 internal server error" på /innloggetAnsatt.
- Køyrar `./run.sh -cif`. Får `psql:/tmp/db_script.sql:4606: ERROR:  role "cloudsqliamuser" does not exist` i tillegg til den vanlege `role "testuser" does not exist`. Framleis feil i innlogging. Vi trur vi får denne fordi vi sletta volumes i -c-steget i run.sh

Vi byrjar å bli svoltne, så då prøver vi drastiske ting.

- Fjerne alle "dangeling" images: `dc down`, så `docker image prune`. [Info om kva image prune gjer.](https://docs.docker.com/engine/reference/commandline/image_prune/) Dette fjerna tydelegvis 3-ish greier, mellom anna containaren "none".
- Fjernar resten av images: `dc down`, så `docker image prune -a`. Fjernar dangling images + alle utan minst ein container knytt til seg. Output: `Total reclaimed space: 5.966GB`.
- `docker images` for å sjå om alt er borte.
- `./run.sh` på nytt medan vi et lunsj. Dette hjalp heller ikkje. Kult. Vi har sånn 7 docker-images no.
  -Vi prøver `docker-network prune`. `docker network ls` listar nettverk. Vi hadde 3 stk. Etter `docker network prune` har vi framleis 3 stk.
- Vi stoppar Alt: `docker-compose down`, så `docker system prune -a`. Dette fjernar images, alle stoppa containarar, networks og volumes. `Total reclaimed space: 7.259GB`. Kult.
- Vi restartar terminalen, i tilfelle det hjelp på noko. `docker-compose down` fyrst.
- Googlar feilmelding: https://github.com/nodejs/node/issues/40702. Finn ut kva problemet var. Tek ein oppgitt pause.
- Bytta ut localhost i vite.config.ts med 127.0.0.1. Då funka ting etter restart av run.sh.
- 🎉🎉🎉

</details>

#### Læringspunkt:

- Å google ting burde ikkje vere steg 16, men kanskje sånn mellom 1 og 3 ein stad.
- Lytt til Erfarne Fjellfolk når dei nevnar IPv6.
- Om ei adresse ser litt rar ut – søk den opp med ein gong. ::1:3000 var jo litt rart, og ville nok leidd oss på rett veg.
- Når feilmeldinga i terminal seier noko om TCP har kanskje feilen noko med nettverk å gjere.
- Det er fint å notere feilsøkingssteg, då har vi betre oversikt over kva vi har gjort.
- Guide frå tidlegare buggar var nyttig i å finne ein stad å starte feilsøkinga, sjølv om vi ikkje burde starta der.

---

### Ukjent feil: Fetch not defined

Dato: 2023-06-20  
Utvikler: Per-Christian  
Case: får feilmelding `Ukjent feil: Fetch not defined`

<details>
<summary>
Oppdater til node 18
</summary>
Om du ikke har nvm sjekk ut [denne linken](https://medium.com/devops-techable/how-to-install-nvm-node-version-manager-on-macos-with-homebrew-1bc10626181) først.

```bash
nvm install 18 --latest-npm
nvm alias default 18
nvm use 18

#evt:
nvm install 18 --default --latest-npm
nvm use 18

#sjekk med:
node -v
```

Kjør pnpm install på nytt i både server og client

```bash
cd client
pnpm install
cd ../server
pnpm install
```

Stop docker images og slett frackend imaget

```bash
docker-compose down
docker images | grep frackend
docker rmi [image id]
run.sh -cfi
```

- Profit!

</details>

---

### Error occurred while trying to proxy: 127.0.0.1:3000/sykefraversstatistikk/antallTreff?

Dato: 2023-08-07
Utviklar: Ingrid

Case:
Får timeout på api-kall og beskjed om feil i tilkopling til proxy.
Det er fyrste dag etter sommarferien, backend hadde 44 commits, frontend 4, sidan sist eg pulla.

<details>
<summary> Feilsøking </summary>

#### Problemet

Det er sannsynlegvis lenge sidan sist nokon prøvde å køyre opp Fia lokalt frå frontend, så eg mistenker feilen handlar om ei endring i backend som frontend ikkje har fått med seg.

- får ikkje tak i filterverdiar fordi timeout(504): GET
  http://localhost:2222/api/sykefraversstatistikk/filterverdier
- også timeout på http://localhost:2222/api/sykefraversstatistikk/publiseringsinfo
- Har også (forhåpentlegvis ikkje relaterte) feilmeldingar om at sida ikkje liker å skulle vise feilmelding-banner samstundes som den skal vise "ny statistikk publiseres"-banner
- Andre timeouts: GET
  http://localhost:2222/api/sykefraversstatistikk og GET
  http://localhost:2222/api/sykefraversstatistikk/antallTreff, sistnemnde får feilmeldingbanneret.

#### Feilsøking

- ./run.sh -cfi
- Sletta images som er relaterte
- Dobbeltsjekka at vi bruker same $DB_DUMP i backend og frontend
- Sjekka for feilmeldingar etter ./run.sh
- Køyrer `pus` i terminal (`docker ps`), ser at lydia-api står som "restarting". Det pleier sjeldan vere bra.
- (Har også "ReferenceError: utilsService is not defined" i frontend-konsollen)
- Er på naisdevice, har oppdatert brew, har pulla nyaste frontend (og backend)

- Køyrer opp med `dc up` og `npm run dev` i client. Får då feilmelding i terminal for docker: `lydia-radgiver-frontend-frackend-1    | [HPM] Error occurred while proxying request 127.0.0.1:3000/sykefraversstatistikk/publiseringsinfo to http://backend:8080/ [ENOTFOUND] (https://nodejs.org/api/errors.html#errors_common_system_errors)
`
- Så kom det (kanskje?) gull:

```
lydia-radgiver-frontend-backend-1 exited with code 1
lydia-radgiver-frontend-backend-1     | Picked up JAVA_TOOL_OPTIONS: -agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005
lydia-radgiver-frontend-backend-1     | Listening for transport dt_socket at address: 5005
lydia-radgiver-frontend-backend-1     | Exception in thread "main"
lydia-radgiver-frontend-backend-1     | java.lang.RuntimeException: Missing required variable STATISTIKK_METADATA_VIRKSOMHET_TOPIC
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.NaisEnvironmentKt.getEnvVar(NaisEnvironment.kt:155)
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.NaisEnvironmentKt.getEnvVar$default(NaisEnvironment.kt:154)
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.Kafka.<init>(NaisEnvironment.kt:83)
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.NaisEnvironment.<init>(NaisEnvironment.kt:14)
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.AppKt.startLydiaBackend(App.kt:69)
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.AppKt.main(App.kt:65)
lydia-radgiver-frontend-backend-1     | 	at no.nav.lydia.AppKt.main(App.kt)
lydia-radgiver-frontend-backend-1 exited with code 1
```

Legg til `STATISTIKK_METADATA_VIRKSOMHET_TOPIC` i `docker-compose.yaml`, hentar verdiar frå backend. Køyrer opp på nytt med `./run.sh -cfi`

Denne gongen får eg feilmelding om `STATISTIKK_SEKTOR_TOPIC` etter å ha venta litt. Eg trur eg ser mønsteret.

</details>

Løysing:
Leggje inn alle manglande kafka-topics i `docker-compose.yaml`. Hentar verdiar frå `nais.yaml` i backend (lydia-api).

Lærdom:

- Framleis fint å køyre opp ting med `dc up` + `pnpm dev`, då får ein betre feilmeldingar.
- Det er lurt å la ting køyre ein stund etter at du har framprovosert feilen, i tilfelle terminalen spyttar ut fleire feilmeldingar etter kvart. Det gjorde den i dag. Det viste seg at om ein venta nokre minutt spytta den ut alle manglande topics.

### Socket-hangup (den som liknar på localhost-ipv6-buggen)

Dato: 2023-09-14  
Utviklar: Ingrid og Christian og Nima (men Thomas har også hatt problemet.)

Case: Får køyrd opp ting, men får

> Noe gikk feil ved innlasting av siden.
> Du kan prøve å logge inn på nytt ved å trykke på denne lenken.

og dei to feilmeldingene du ser i "details"-blokker under her.

<details>
<summary>
Feilmelding frå `./run.sh`:
</summary>

```bash
10:22:57 AM [vite] http proxy error at /innloggetAnsatt:
Error: socket hang up
at connResetException (node:internal/errors:717:14)
at Socket.socketOnEnd (node:_http_client:526:23)
at Socket.emit (node:events:525:35)
at endReadableNT (node:internal/streams/readable:1359:12)
at process.processTicksAndRejections (node:internal/process/task_queues:82:21)
```

</details>

<details>
<summary>
Feilmelding frå `docker logs [frackend-container-id]`
</summary>

```bash
[nodemon] watching path(s): *.*
[nodemon] watching extensions: ts,json
[nodemon] starting `ts-node server.ts`
/home/node/app/node_modules/ts-node/src/index.ts:859
    return new TSError(diagnosticText, diagnosticCodes, diagnostics);
           ^
TSError: ⨯ Unable to compile TypeScript:
app.ts(78,64): error TS2554: Expected 2 arguments, but got 3.

    at createTSError (/home/node/app/node_modules/ts-node/src/index.ts:859:12)
    at reportTSError (/home/node/app/node_modules/ts-node/src/index.ts:863:19)
    at getOutput (/home/node/app/node_modules/ts-node/src/index.ts:1077:36)
    at Object.compile (/home/node/app/node_modules/ts-node/src/index.ts:1433:41)
    at Module.m._compile (/home/node/app/node_modules/ts-node/src/index.ts:1617:30)
    at Module._extensions..js (node:internal/modules/cjs/loader:1310:10)
    at Object.require.extensions.<computed> [as .ts] (/home/node/app/node_modules/ts-node/src/index.ts:1621:12)
    at Module.load (node:internal/modules/cjs/loader:1119:32)
    at Function.Module._load (node:internal/modules/cjs/loader:960:12)
    at Module.require (node:internal/modules/cjs/loader:1143:19) {
  diagnosticCodes: [ 2554 ]
}
[nodemon] app crashed - waiting for file changes before starting...
```

</details>

<details>
<summary>
Feilsøking
</summary>
- `dc down`, så `colima stop`. Start colima att og køyr `/run.sh`. Dette + litt venting løyste det hos Thomas.
- `brew update` og `brew upgrade`
- Køyrer opp `docker compose up` og `npm run dev` kvar for seg for å kunne sjå fleire loggar. Ser same feil, no tydelegare at den er sendt frå frontend. Får ikkje noko vettugt frå `docker logs [lydia-api-id]`
- prøvar å køyre opp med `./run.sh -cfi`
- Pullar nyaste endringar frå git. Får same feil.
- Slettar frackend-, wonderwall- og backend-imaget. `./run.sh`. Då funka det hos Ingrid etterpå, men ikkje hos Christian.
- Etter litt andre random steg fungerer det hos Christian også.
- Slett absolutt alt: `dc down`, så `docker system prune -a`. Då fungerte det hos Nima også.

</details>

Konklusjon:  
Vi veit ikkje heilt kva som var gale. Kanskje frackend, kanskje wonderwall. Prøv litt ulike ting, det er vårt beste forslag.

---

### Klarer ikke å laste ned backend fra ghcr.io

Fikk authentication feil ven nedlasting... Kjørte `docker logout ghcr.io` og ble glad igjen.
Litt usikker på hva som skjedde.

# Henvendelser

Spørsmål knyttet til koden eller prosjektet kan stilles som issues her på GitHub

## For NAV-ansatte

Interne henvendelser kan sendes via Slack i kanalen [#team-pia-utvikling](https://nav-it.slack.com/archives/C02T6RG9AE4).
