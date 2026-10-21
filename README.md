# Team Pia frontend-monorepo

Dette repoet samler frontendene til Team Pia i ett pnpm-workspace. Hver app har sin egen README med oppsett og kjøring:

- [Fia arbeidsgiver](apps/fia-arbeidsgiver-frontend/README.md)
- [Lydia rådgiver](apps/lydia-radgiver-frontend/README.md)
- [Min IA](apps/min-ia/readme.md)

## Felles oppsett

Bruk Node.js 26 eller nyere og pnpm 11. Kjør `pnpm install` fra roten. Tilgang til private `@navikt`-pakker krever lesetilgang til GitHub Packages.

Roten har én `pnpm-lock.yaml` og ett `pnpm-workspace.yaml` for alle appene.

## Kjør lokalt

Kjør kommandoene fra monorepoets rot etter `pnpm install`:

| App | Kommando |
| --- | --- |
| Fia arbeidsgiver | `cd apps/fia-arbeidsgiver-frontend && ./run.sh` |
| Lydia rådgiver | `cd apps/lydia-radgiver-frontend && ./run.sh` |
| Min IA | `pnpm --filter min-ia dev` |

Fia og Lydia starter lokale avhengigheter med Docker Compose via `run.sh`. For Fia kan du også kjøre `pnpm dev` og `pnpm mocks` i hver sin terminal fra appmappen. Se appenes README-er over for krav til Docker, innlogging og lokalt oppsett.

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
