# Organize code by business module and enforce dependency boundaries

Each business module owns its domain, application, infrastructure, and
presentation under `src/modules/<module>`. Keeping those layers together gives
each bounded context a clear owner as the application grows. ESLint enforces
dependency direction so domain rules and use cases can run independently of
frameworks and external services.

Application code defines ports and depends on the domain. Infrastructure
implements those ports and reaches another module through its public
`index.ts`. Presentation uses the application layer, and Next.js routes and
Server Actions in `src/app` use presentation and wire dependencies through each
module's `composition.ts`. Shared code follows the same layer rules and is
available to all modules.

## Considered options

- Grouping the project by layer would spread each module's code across several
  top-level folders and make ownership less apparent.
- Letting one application layer call another module directly would save an
  adapter. Using an application port keeps that integration replaceable and
  lets use cases be tested independently.
