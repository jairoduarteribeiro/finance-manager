This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

For first-time setup, copy the development environment template. In
`.devcontainer/.env`, set non-empty values for `POSTGRES_PASSWORD` and
`PGADMIN_DEFAULT_PASSWORD` before opening the dev container. Set
`PGADMIN_DEFAULT_EMAIL` to the email address you want to use for pgAdmin.

```bash
cp .devcontainer/.env.example .devcontainer/.env
```

Open the project in its dev container, or rebuild it if it is already open.
Compose starts PostgreSQL and waits for an authenticated connection before
starting `web`. The dev container installs the locked Bun dependencies, Git
hooks, and Chromium with its system dependencies. Start the development server
inside `web`.

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

This Compose setup is for local development. From `web`, the database is
available at `db:5432` with the `POSTGRES_*` settings from `.devcontainer/.env`.
The named volume keeps the database across container rebuilds. PostgreSQL uses
those settings to initialize an empty volume, so changing the env file later
requires updating the existing database credentials as well.

Edit `src/app/page.tsx` to update the home page.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Quality checks

| Command                    | What it runs                                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `bun run lint`             | ESLint, including Clean Code rules and [architecture boundaries](docs/adr/0001-module-boundaries.md) |
| `bun run typecheck`        | Next.js route type generation and TypeScript                                                         |
| `bun run format:check`     | Prettier with Tailwind class sorting. Run `bun run format` to apply fixes.                           |
| `bun run test`             | Unit and integration tests. Run `bun run test:watch` while developing.                               |
| `bun run test:unit`        | Colocated `*.test.ts(x)` files for domain logic, use cases, and components                           |
| `bun run test:integration` | Colocated `*.integration.test.ts(x)` files for adapters that perform real I/O                        |
| `bun run test:coverage`    | Unit and integration tests with Istanbul coverage                                                    |
| `bun run test:e2e`         | Chromium tests in `e2e/**/*.spec.ts` against a production build on port 3100                         |

The pre-commit hook applies ESLint and Prettier fixes to staged files, then
typechecks and runs unit tests against the staged tree. Commits from the host
use the running dev container. In an existing dev container, run `bun ci`,
`bun run hooks:install`, and `bun run test:e2e:install` to finish setup.

GitHub Actions requires formatting, lint, typecheck, build, coverage, and
end-to-end tests through the **Quality gate**. The first Vitest test activates
global 90% thresholds for statements, branches, functions, and lines across
`src/modules` and `src/shared`, excluding tests and composition roots. CI
builds the Playwright image when a spec is present. The TODOs in
`vitest.config.mts` and `playwright.config.ts` track removing the temporary
empty-suite allowances.

## Run tests with Docker

From the project root, run any of the following with Docker and Compose v2.
GitHub Actions runs coverage and E2E using this same Compose file.

```bash
docker compose -f compose.test.yaml run --build --rm unit
docker compose -f compose.test.yaml run --build --rm tests
docker compose -f compose.test.yaml run --build --rm e2e
docker compose -f compose.test.yaml down
```

`unit` runs without PostgreSQL. `tests` runs Vitest with Istanbul coverage.
`e2e` includes Chromium and runs Playwright against its own production build.
The two database-backed suites use a dedicated PostgreSQL service with
memory-backed storage and no published port. Use `down` to stop that service
and release its memory. To run concurrent test stacks, pass a different
`-p <project-name>` before `-f` in every command for each stack.

## Run production with Docker

Create `.env.docker-production` with the pooled Neon `DATABASE_URL` and TLS
hostname verification. Compose injects the URL at runtime. Environment files
are excluded from the build context.

```bash
docker compose --env-file .env.docker-production up --build --detach --wait
```

The app listens on `127.0.0.1:3000` on the host. Set `WEB_PORT` in the same
env file to change the host port. Use your reverse proxy or hosting platform
to terminate HTTPS. The image supports Linux `arm64` and `amd64`. It runs the
Next.js standalone server as a non-root user on Node.js 24 Distroless and
serves both Next.js and public assets. The build downloads Geist from Google
Fonts.

To build and run the image directly, pass the same env file to `docker run`.
The local smoke check starts its own container and checks the home page and
its stylesheet without connecting to Neon. CI runs that check on `amd64`.

```bash
docker build --tag finance-manager:local .
bash scripts/smoke-image.sh finance-manager:local
docker run --rm --env-file .env.docker-production \
  --publish 127.0.0.1:3000:3000 finance-manager:local
```

## Database access and tests

Open http://localhost:5050 and sign in with `PGADMIN_DEFAULT_EMAIL` and
`PGADMIN_DEFAULT_PASSWORD` from `.devcontainer/.env`. The Development server
is registered on first initialization. Enter `POSTGRES_PASSWORD` to connect.
pgAdmin stores its settings in the `pgadmin-data` volume.

Set `DATABASE_URL` for the application on the server. In production, use the
pooled Neon connection string with TLS hostname verification. Keep a direct
connection URL separately for future migrations. Create the Neon project with
PostgreSQL 19 to match local development. No schema or migrations exist yet.

Integration and E2E commands create separate disposable databases on the
`db-test` PostgreSQL service, then drop them after the run. The service uses
memory-backed storage. CI provisions a separate PostgreSQL service per job.
Unit tests do not require a database. Integration files and E2E tests run
sequentially. When database-writing tests are introduced, their fixtures must
restore the schema-specific baseline before each test attempt, including
retries. `test:watch` keeps its database until the process exits.

Only one E2E run may execute in a checkout at a time. If an interrupted run
leaves `.e2e-lock`, remove that directory before running E2E again. The test
service must be available via `TEST_DATABASE_URL` when running outside the
devcontainer.
