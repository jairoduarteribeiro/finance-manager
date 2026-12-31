<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Code Review

Skip mechanical changes in the following paths during routine review.

- Generated lockfiles (`.devcontainer/devcontainer-lock.json`, `skills-lock.json`, `bun.lock`).
- Imported agent skills and their symlinks (`.agents/skills/**`, `.claude/skills/**`).
- Generated Prisma client (`src/shared/infrastructure/generated/**`).
- Build output and generated types (`.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `**/*.tsbuildinfo`, `prototype/.proto/**`, `prototype/dist-proto/**`).
- Test output (`coverage/**`, `playwright-report/**`, `test-results/**`, `blob-report/**`, `playwright/.cache/**`).

Review changes to dependencies, provenance, executable behavior, or secret exposure even in these paths. Review application code, prototype source, tests, SQL migrations, and CI and deployment configuration as usual.

Apply the checklist in [SECURITY.md](SECURITY.md) when reviewing security-sensitive changes.
