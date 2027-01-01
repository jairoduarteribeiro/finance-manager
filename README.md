# Finance Manager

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
hooks, and Chromium with its system dependencies. From the project root inside
`web`, copy the application environment template on first setup.

```bash
cp .env.example .env.local
```

In `.env.local`, point both `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to
`db:5432` using the `POSTGRES_*` settings from `.devcontainer/.env`. Set
`BETTER_AUTH_SECRET` to a random secret of at least 32 bytes. Pass `.env.local`
explicitly to Bun so the Prisma migration receives `DATABASE_URL_UNPOOLED`.

```bash
bun run db:generate
bun --env-file=.env.local run db:migrate
```

The migration creates the schema. To create the initial administrator, run the
seed command in a private, interactive terminal. It prints a temporary
password valid for 24 hours when it creates the account.

```bash
bun --env-file=.env.local run identity:operator seed administrator admin@example.test "Administrator"
```

Start the application with `bun dev`.

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

This Compose setup is for local development. From `web`, the database is
available at `db:5432` with the `POSTGRES_*` settings from `.devcontainer/.env`.
The named volume keeps the database across container rebuilds. PostgreSQL uses
those settings to initialize an empty volume, so changing the env file later
requires updating the existing database credentials as well.

## Quality checks

| Command                    | What it runs                                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `bun run lint`             | ESLint, including Clean Code rules and [architecture boundaries](docs/adr/0001-module-boundaries.md) |
| `bun run lint:files`       | ShellCheck, markdownlint, actionlint, and Hadolint                                                   |
| `bun run typecheck`        | Next.js route type generation and TypeScript                                                         |
| `bun run format:check`     | Prettier with Tailwind class sorting. Run `bun run format` to apply fixes.                           |
| `bun run test`             | Unit and integration tests. Run `bun run test:watch` while developing.                               |
| `bun run test:unit`        | Tests in `test/unit/` for domain logic, use cases, and components                                    |
| `bun run test:integration` | Tests in `test/integration/` for adapters that perform real I/O                                      |
| `bun run test:coverage`    | Unit and integration tests with Istanbul coverage                                                    |
| `bun run test:e2e`         | Chromium tests in `test/e2e/` against a production build on port 3100                                |

The pre-commit hook applies ESLint and Prettier fixes to staged files, then
runs the file linters, typechecks, and runs unit tests against the staged tree.
Commits from the host use the running dev container. A new dev container sets up
the linters automatically. In an existing dev container, run
`sudo sh scripts/install-quality-tools.sh /usr/local/bin`, `bun ci`,
`bun run hooks:install`, and `bun run test:e2e:install` to finish setup.

GitHub Actions requires formatting, code lint, file lint, typecheck, build,
coverage, and end-to-end tests through the **Quality gate**. Unit, integration,
and E2E suites must each contain tests. The combined Vitest run enforces a global
minimum of 90% for statements, branches, functions, and lines across
`src/modules` and `src/shared`, excluding composition roots and
generated source. The workflow run's **Summary** shows totals and per-file
coverage. Local runs also write an HTML report at `coverage/index.html`.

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
Use `bun run test:coverage` in the devcontainer to keep the reports locally.
`e2e` includes Chromium and runs Playwright against its own production build.
The two database-backed suites use a dedicated PostgreSQL service with
memory-backed storage and no published port. Use `down` to stop that service
and release its memory. To run concurrent test stacks, pass a different
`-p <project-name>` before `-f` in every command for each stack.

## Run production with Docker

Create `.env.docker-production` with the pooled Neon `DATABASE_URL` and TLS
hostname verification, the public HTTPS `BETTER_AUTH_URL`, and `BETTER_AUTH_SECRET`. Compose injects these settings at runtime. Environment files
are excluded from the build context.

```bash
docker compose --env-file .env.docker-production up --build --detach --wait
```

The app listens on `127.0.0.1:3000` on the host. Set `WEB_PORT` in the same
env file to change the host port. Use your reverse proxy or hosting platform
to terminate HTTPS. The image supports Linux `arm64` and `amd64`. It runs the
Next.js standalone server as a non-root user on Node.js 24 Distroless and
serves both Next.js and public assets.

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

Open <http://localhost:5050> and sign in with `PGADMIN_DEFAULT_EMAIL` and
`PGADMIN_DEFAULT_PASSWORD` from `.devcontainer/.env`. The Development server
is registered on first initialization. Enter `POSTGRES_PASSWORD` to connect.
pgAdmin stores its settings in the `pgadmin-data` volume.

Set `DATABASE_URL` for the application on the server. In production, use the
pooled Neon connection string with TLS hostname verification. Keep a direct
connection URL separately for Prisma migrations and authorized operator commands. Set `DATABASE_URL_UNPOOLED` in the environment where those commands run. Use PostgreSQL 19 for local parity.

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

## Production release

The production job runs after the quality gate on `main`. It applies committed
Prisma migrations through the direct Neon connection, creates a Docker
deployment on Vercel, probes the database-backed readiness endpoint, and
promotes that deployment. Keep migrations compatible with the code currently
serving traffic. An application rollback keeps the applied schema.

- In the GitHub `production` environment, set `DATABASE_URL_UNPOOLED` and
  `VERCEL_TOKEN` as secrets and set `VERCEL_ORG_ID` (the Vercel Team ID,
  `team_...`, not a personal User ID) and `VERCEL_PROJECT_ID` (`prj_...`) as
  variables.
- In Vercel, use the Container preset and configure routing for port 3000.
  Set `DATABASE_URL` to the pooled Neon URL with a runtime role that has only
  the required table privileges. Set `BETTER_AUTH_URL` to the canonical
  production HTTPS origin and set a dedicated `BETTER_AUTH_SECRET`.
- Protect generated deployments with Vercel Authentication. Give previews a
  separate database and auth secret, and use synthetic accounts and data.
  `vercel.json` leaves production deployment creation to the GitHub workflow.
- The daily retention workflow removes audit events older than 90 days and
  clears expired sessions, verification challenges, and rate-limit records.

### Provision and recover the administrator

After applying the initial migration, run one of these commands from a private,
interactive terminal with the direct URL for the intended environment available
as `DATABASE_URL_UNPOOLED`. Generate the Prisma client first.
In the local Dev Container, use `bun --env-file=.env.local run` in place of
`bun run` to load the database URL from `.env.local`.

```bash
bun run identity:operator seed primaryoperator operator@example.test "Operator"
bun run identity:operator recover-password
bun run identity:operator recover-mfa
```

The seed creates the initial admin once. The recovery commands issue a temporary
password and revoke previous access. `recover-password` preserves an enrolled
authenticator. `recover-mfa` clears the old authenticator and recovery codes so
the administrator can register a replacement after changing the temporary
password. The operator commands write audit events and display the temporary
password only in the terminal. Store the authenticator recovery codes offline.

## ProtoHQ

The gallery uses the app's React form components and styles with synthetic data.
`bun run proto:check` validates the gallery and `bun run proto:build` produces
a local review build. Use `bun run proto:dev` for interactive review. ProtoHQ
may prompt you to sign in for interactive commands.
