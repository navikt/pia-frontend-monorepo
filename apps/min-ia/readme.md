# Forebygge og redusere fravær

Landingsside for selvbetjente IA-tjenester

Denne kopien bygges og testes i monorepoets [Min IA-workflow](../../.github/workflows/min-ia.yaml). Det opprinnelige `min-ia`-repoet beholder ansvaret for deploy.

# Kjøre lokalt med hot-reload

Opprett `apps/min-ia/.env.local` med følgende innhold før du starter appen:

```dotenv
DECORATOR_ENV=dev
DECORATOR_BREADCRUMB_THIS_PAGE_URL=https://forebygge-fravar.intern.dev.nav.no/forebygge-fravar
MIN_SIDE_ARBEIDSGIVER_URL=https://arbeidsgiver.intern.dev.nav.no/min-side-arbeidsgiver
SYKEFRAVARSSTATISTIKK_URL=http://localhost:3000/forebygge-fravar/sykefravarsstatistikk
KONTAKT_OSS_ARBEIDSGIVER_URL=https://arbeidsgiver-kontakt-oss.dev.nav.no/kontakt-oss
```

Variablene konfigurerer dekoratøren og lenkene på forsiden. Sykefraværsstatistikken peker på den lokale appen, mens de andre URL-ene peker på utviklingsmiljøene. Filen er ignorert av Git. Start dev-serveren på nytt hvis du endrer den.

Kjør kommandoene nedenfor fra `apps/min-ia`:

- Autentiser deg i Naisdevice hvis du skal bruke Navs dekoratør.
- Installer avhengigheter: `pnpm install`
- Kjør opp applikasjon: `pnpm dev`
- Åpne applikasjonen på `http://localhost:3000/forebygge-fravar` (for Safari browser, legg til `"ws://localhost:3000",` i `connect-src` variabel i `sp.js` fil.

# Kjøre applikasjonen med Docker:

## Autentiser med Naisdevice og bygg docker image

0. Kjør `nais login` for å autentisere deg i Naisdevice. Dette er nødvendig for å kunne laste ned Chainguard image som
   brukes i Dockerfile-en.
1. Om du ikke har gjort det før: kjør `pnpm build`
2. Autentiser deg i Naisdevice hvis du skal bruke NAVs dekoratør.
3. Start container runtime (f.eks docker desktop eller colima)
4. Kjør `docker build . -t min-ia` fra rotmappen
5. Kjør `docker run -p 3000:3000 min-ia` fra rotmappen.
6. For å stoppe, kjør `docker kill <id>`, hvor id-en hentes ved å kjøre `docker ps`

## Fix: build med Colima (hvis du ikke bruker Docker Desktop)

Hvis du kjører Docker med Colima, og får feilmeldingen`parent snapshot sha256:[hash] does not exist: not found`,

og/eller får følgende warning ved bygging av docker image:

`DEPRECATED: The legacy builder is deprecated and will be removed in a future release.
Install the buildx component to build images with BuildKit:`

kan det hjelpe å

0. installere docker BuildKit med brew `brew install docker-buildx`
1. oppdatere Docker config og legge til i `~/.docker/config.json` (👉 sjekk at lenken til `cli-plugins` er riktig for din
   maskin):

```json
{
  "cliPluginsExtraDirs": [
    "/opt/homebrew/lib/docker/cli-plugins"
  ]
}
```

2. restart docker runtime (f.eks Colima) og bygg docker image på nytt

---

# Kontakt

- For spørsmål eller henvendelser, opprett gjerne et issue her på GitHub.
- Koden utvikles og driftes av Team IA i [Produktområde arbeidsgiver](https://navno.sharepoint.com/sites/intranett-prosjekter-og-utvikling/SitePages/Produktomr%C3%A5de-arbeidsgiver.aspx).
- Slack-kanal [#team-pia](https://nav-it.slack.com/archives/C02DL347ZT2)
