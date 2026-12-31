# Own identity and access in the application

The Identity and Access module owns account provisioning, access profiles, and the required password change after provisioning or an administrative reset. Use self-hosted Better Auth behind application ports and validate sessions against PostgreSQL through Prisma so revocations take effect on the next request. Next.js entry points expose the supported flows, and application use cases enforce the separation between account administration and the shared financial area.
