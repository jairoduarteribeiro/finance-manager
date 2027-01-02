<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Devcontainer Execution

Project dependencies and tools (`node_modules` Linux binaries, `bun`, linters, Chromium, and the `db`/`db-test` hosts) live inside the devcontainer. See [README.md](README.md) for setup and quality-check commands.

- **Already inside the devcontainer** (`/.dockerenv` or `/run/.containerenv` exists, e.g., VS Code Copilot Chat in the container): run project commands directly.
- **On the host** (CLI agents such as Codex, Claude Code, Antigravity): MUST run all project toolchain commands via `sh scripts/devcontainer-exec.sh <command...>`.
  - It discovers the running devcontainer (`devcontainer.local_folder` label) and runs `docker exec` with the container user and matching working directory; if stopped, it starts the devcontainer with `devcontainer` or `npx --yes @devcontainers/cli@0.93.0` and leaves it running.
- **Always inside the devcontainer**: `bun`, `bunx`, `prisma`, `vitest`, `playwright`, `eslint`, `prettier`, `tsc`, `next`, `proto`, `shellcheck`, `actionlint`, `hadolint`, `markdownlint-cli2`, `node_modules/.bin/*`, and project scripts in `scripts/` that depend on them.
- **Compound commands**: wrap shell operators (`&&`, `|`, redirects) inside `sh -c '...'`, e.g. `sh scripts/devcontainer-exec.sh sh -c 'bun run typecheck && bun run lint'`.
- **Host-only commands** (when outside the container): `git` (its pre-commit hook delegates to the devcontainer) and `docker` / `docker compose` (`compose.test.yaml`, `docker build`, `scripts/smoke-image.sh`; no Docker-in-Docker).
- **No host fallback**: if Docker is stopped or the devcontainer cannot start (e.g., missing `.devcontainer/.env`), stop and report the error. NEVER fall back to host `node`/`npx` or install `bun`/linters on the host.

## GitHub Delivery

Use the local [ship-branch](.agents/skills/ship-branch/SKILL.md) skill (combining `github-issues` and `pr-writer`) for GitHub delivery on Project `#2` (`jairoduarteribeiro/projects/2`):

- **Branch ready to integrate**: push branch, create/reuse an English Issue (`type` + repo `labels` + requester/owner assignee), add it to Project `#2` (`In Progress`), and open a ready (non-draft) PR with matching labels/assignee and `Closes #<n>`.
- **Finalize / merge**: only after `Quality gate` is green, branch is clean/up-to-date, and all review threads are resolved — squash-merge (`gh pr merge --squash --delete-branch`), delete local/remote branch, pull `main`, and verify Project `#2` status is `Done`.

## Code Review

Skip mechanical changes in the following paths during routine review.

- Generated lockfiles (`.devcontainer/devcontainer-lock.json`, `skills-lock.json`, `bun.lock`).
- Imported agent skills and their symlinks (`.agents/skills/**`, `.claude/skills/**`).
- Generated Prisma client (`src/shared/infrastructure/generated/**`).
- Build output and generated types (`.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `**/*.tsbuildinfo`, `prototype/.proto/**`, `prototype/dist-proto/**`).
- Test output (`coverage/**`, `playwright-report/**`, `test-results/**`, `blob-report/**`, `playwright/.cache/**`).

Review changes to dependencies, provenance, executable behavior, or secret exposure even in these paths. Review application code, prototype source, tests, SQL migrations, and CI and deployment configuration as usual.

Apply the checklist in [SECURITY.md](SECURITY.md) when reviewing security-sensitive changes.
