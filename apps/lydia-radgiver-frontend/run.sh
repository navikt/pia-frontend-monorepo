#!/usr/bin/env bash

set -euo pipefail

script_name="${0##*/}"
show_help=false
initialize_database=false
update_images=false
local_backend=false

while getopts ":hifl" opt; do
  case "$opt" in
    h) show_help=true ;;
    i) initialize_database=true ;;
    f) update_images=true ;;
    l) local_backend=true ;;
    \?)
      printf 'Ugyldig flagg: -%s\n' "$OPTARG" >&2
      printf 'Bruk: %s [-h] [-i] [-f] [-l]\n' "$script_name" >&2
      exit 1
      ;;
    :)
      printf 'Flagget -%s mangler argument.\n' "$OPTARG" >&2
      exit 1
      ;;
  esac
done
shift "$((OPTIND - 1))"

if (($# > 0)); then
  printf 'Uventet posisjonelt argument: %s\n' "$1" >&2
  printf 'Bruk: %s [-h] [-i] [-f] [-l]\n' "$script_name" >&2
  exit 1
fi

if [[ "$show_help" == true ]]; then
  printf 'Starter Lydia-utviklermiljøet. Compose må være versjon 2.24.4 eller nyere.\n'
  printf 'Bruk: %s [-h] [-i] [-f] [-l]\n' "$script_name"
  printf '  -h viser denne hjelpen uten å starte verktøy eller tjenester\n'
  printf '  -i ADVARSEL: sletter Compose-volumes, inkludert PostgreSQL-data, og importerer en datadump\n'
  printf '  -f henter oppdaterte images og bygger byggbare tjenester på nytt\n'
  printf '  -l bygger lokal backend fra ../../../lydia-api i stedet for å bruke det publiserte imaget\n'
  exit 0
fi

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd -- "$script_dir/../.." && pwd)"
cd "$script_dir"

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

for command_name in node pnpm docker; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    fail "Fant ikke $command_name. Installer eller aktiver verktøyet før du starter Lydia-miljøet."
  fi
done

node_version="$(node -p 'process.versions.node')"
if [[ ! "$node_version" =~ ^([0-9]+)\. ]] || ((10#${BASH_REMATCH[1]} < 26)); then
  fail "Node.js 26 eller nyere kreves. Installer en støttet Node.js-versjon og prøv igjen."
fi

expected_pnpm_version="$(
  cd "$repo_root"
  node -e '
    const packageManager = require("./package.json").packageManager;
    const match = typeof packageManager === "string" && packageManager.match(/^pnpm@([^+]+)(?:\+.*)?$/);
    if (!match) process.exit(1);
    process.stdout.write(match[1]);
  '
)" || fail "Kunne ikke lese pnpm-versjonen fra monorepoets package.json."
installed_pnpm_version="$(pnpm --version)"
if [[ "$installed_pnpm_version" != "$expected_pnpm_version" ]]; then
  fail "Feil pnpm-versjon: monorepoet krever $expected_pnpm_version, men $installed_pnpm_version er aktiv. Aktiver riktig pnpm-versjon."
fi

compose_version_output="$(docker compose version 2>&1)" ||
  fail "Kunne ikke kjøre «docker compose version». Installer Docker Compose-pluginen."
if [[ ! "$compose_version_output" =~ ([0-9]+)\.([0-9]+)\.([0-9]+) ]]; then
  fail "Kunne ikke lese Docker Compose-versjonen. Installer Docker Compose 2.24.4 eller nyere."
fi
compose_major="${BASH_REMATCH[1]}"
compose_minor="${BASH_REMATCH[2]}"
compose_patch="${BASH_REMATCH[3]}"
if ((10#$compose_major < 2 ||
    (10#$compose_major == 2 && 10#$compose_minor < 24) ||
    (10#$compose_major == 2 && 10#$compose_minor == 24 && 10#$compose_patch < 4))); then
  fail "Docker Compose 2.24.4 eller nyere kreves for denne konfigurasjonen. Oppdater Docker Compose."
fi

if ! docker buildx version >/dev/null 2>&1; then
  fail "Docker Buildx er ikke tilgjengelig. Installer eller aktiver Docker Buildx før du fortsetter."
fi
if ! docker info >/dev/null 2>&1; then
  fail "Docker-daemonen er ikke tilgjengelig. Start Colima eller Docker Desktop og prøv igjen."
fi
if [[ "${DOCKER_BUILDKIT:-}" == "0" ]]; then
  fail "DOCKER_BUILDKIT=0 er ikke støttet. Fjern innstillingen eller sett den til 1."
fi

npmrc_path="${HOME:-}/.npmrc"
if [[ ! -r "$npmrc_path" || ! -s "$npmrc_path" ]]; then
  fail "Filen $npmrc_path mangler, er tom eller kan ikke leses. Se README-en for oppsett av GitHub Packages."
fi

if [[ "$initialize_database" == true ]]; then
  for command_name in curl psql; do
    if ! command -v "$command_name" >/dev/null 2>&1; then
      fail "Fant ikke $command_name, som kreves for -i. Installer verktøyet før du initialiserer databasen."
    fi
  done
fi

if [[ "$local_backend" == true ]]; then
  backend_dir="$script_dir/../../../lydia-api"
  if [[ ! -f "$backend_dir/Dockerfile" || ! -d "$backend_dir/build/install/lydia-api/lib" ]]; then
    fail "Lokal backend mangler Dockerfile eller build/install/lydia-api/lib. Kjør ./gradlew clean installDist fra lokal lydia-api og prøv igjen."
  fi
fi

compose=(docker compose -f "$script_dir/docker-compose.yaml")
if [[ "$local_backend" == true ]]; then
  compose+=(-f "$script_dir/docker-compose.local-backend.yaml")
fi

if ! "${compose[@]}" config --quiet; then
  fail "Docker Compose-konfigurasjonen er ugyldig. Kontroller Compose-filene og Docker Compose-versjonen."
fi

cd "$repo_root"
pnpm install --frozen-lockfile --filter pia-lydia-client... --filter pia-lydia-server...

if [[ "$initialize_database" == true ]]; then
  printf 'ADVARSEL: -i sletter alle Compose-volumes, inkludert eksisterende PostgreSQL-data.\n' >&2
  dump_file="$(mktemp)"
  trap 'rm -f "$dump_file"' EXIT
  curl --fail --location \
    --output "$dump_file" \
    https://raw.githubusercontent.com/navikt/lydia-api/3a34376fbe9feb75ce3a6ae87d06e06d0bb02f77/scripts/db/lydia-api-container-db_localhost-2026_11_10_17_11_44-dump.sql

  "${compose[@]}" down -v
  "${compose[@]}" up -d postgres

  postgres_ready=false
  for attempt in {1..30}; do
    if "${compose[@]}" exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1; then
      postgres_ready=true
      break
    fi
    sleep 1
  done
  if [[ "$postgres_ready" != true ]]; then
    fail "PostgreSQL ble ikke klar innen 30 sekunder. Kontroller Docker-containeren og prøv igjen."
  fi

  PGPASSWORD=test psql -h localhost -p 5432 -U postgres -f "$dump_file" >/dev/null
fi

if [[ "$update_images" == true ]]; then
  "${compose[@]}" pull --ignore-buildable
  "${compose[@]}" build --pull
fi

"${compose[@]}" up -d --build
cd "$script_dir/client"
pnpm dev
