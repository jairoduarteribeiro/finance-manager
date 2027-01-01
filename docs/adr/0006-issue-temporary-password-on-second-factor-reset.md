# Issue a temporary password during second factor reset

When an administrator performs a second factor reset for a user account, the
operation removes the existing authenticator and recovery codes, ends previous
sessions, and replaces the password with a 24-hour temporary password rather
than preserving the user's current password. This mirrors the emergency
`recover-mfa` operator command and closes the window where a compromised password
alone could sign in and register an attacker's authenticator.

## Considered options

- Preserving the existing password would save a step when a user simply replaces
  a device, but it leaves the account protected only by a password with no
  expiry deadline until the next sign-in.
