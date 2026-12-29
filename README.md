This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Open the project in its dev container. It installs the locked Bun dependencies,
Git hooks, and Chromium with its system dependencies. Start the development server.

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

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
installs Chromium when the first Playwright spec is present. The TODOs in
`vitest.config.mts` and `playwright.config.ts` track removing the temporary
empty-suite allowances.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
