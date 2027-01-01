# Security Review

Use this checklist when changes affect access, sensitive data, or production
infrastructure.

## Identity and access

- Enforce authorization on the server for every protected route and Server
  Action. Check permissions for the requested resource and operation. Preserve
  the separation between administration and the shared financial workspace.
- Require a password change after provisioning, a password reset, or a second
  factor reset. Enforce MFA for all accounts and require recent verification
  for sensitive actions such as provisioning accounts, resetting passwords or
  second factors, voluntary password changes, and regenerating recovery codes.
- Check session expiry and revocation against the database. Verify that
  credential changes and recovery revoke affected sessions and invalidate
  pending challenges as part of the credential update.
- Preserve rate limits and generic login and recovery errors. Check challenge
  expiry and ensure each recovery code can be used only once, including under
  concurrent requests.

## Inputs and sensitive data

- Validate types, lengths, and allowed values on the server. Use parameterized
  database queries and escape untrusted content when rendering it.
- Protect requests that change state against CSRF. Check the trusted origin,
  use HTTPS and `Secure` session cookies in production, and verify `HttpOnly`
  and `SameSite` settings. Use `Cache-Control: no-store` on responses carrying
  credentials or recovery codes.
- Keep secrets in environment-specific secret stores. Keep credentials, session
  tokens, MFA codes, and sensitive personal or financial data out of logs, error
  responses, and build artifacts. Use synthetic data in fixtures. Show newly
  issued credentials only to authorized users or operators.
- Audit privileged operations and security-relevant failures without recording
  credential values. Check that retention changes preserve required audit
  records and remove expired sessions, challenges, and rate-limit records.

## Infrastructure and dependencies

- Keep runtime database privileges minimal and separate from migration and
  operator access. Verify database TLS hostname checks and give protected
  previews isolated credentials and synthetic data.
- Review changes to dependency sources, versions, install scripts, and known
  vulnerabilities, including changes in lockfiles. Pin GitHub Actions to commit
  SHAs and container images to digests. Limit workflow permissions and keep
  production secrets out of untrusted PR workflows.
- Check that migrations remain compatible with the version serving traffic
  during deployment and after an application rollback. Review changes to data
  access, constraints, and retention before promotion. See the
  [production release procedure](README.md#production-release).

## Review evidence

- For changed identity flows, check regression coverage for denied access,
  expired credentials, and revoked sessions as applicable. Include concurrent
  requests when a flow depends on single use or atomic updates.
- Record each finding with its location, security impact, and a proposed fix.
- Use the [OWASP Application Security Verification Standard](https://asvs.owasp.org/)
  for additional checks relevant to the change.
