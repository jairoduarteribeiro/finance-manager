# Apply production migrations before promoting releases

GitHub Actions runs Prisma's production migration command after the quality gate succeeds on `main`, using a direct Neon connection. Serialize production releases and let GitHub Actions create the corresponding Vercel Docker deployment after migration succeeds, because a generated Vercel URL can serve a staged production deployment before custom domains are assigned.

## Consequences

- The serving version still uses the database during migration, so migrations must be compatible with that version. A production promotion failure leaves the prior version serving against the updated schema.
- Provision the single administrator with an explicit, repeatable seed after the initial migration. Re-running the seed preserves the existing administrator's credentials.
- Protect preview deployments and use isolated credentials and synthetic data for preview databases.
