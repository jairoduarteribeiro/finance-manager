# Verify recent second factor inline for sensitive actions

Sensitive operations on already-loaded authenticated pages (creating a user
account, password reset, second factor reset, regenerating recovery codes, and
submitting a voluntary password change after the 5-minute window lapses) confirm
recent second factor verification through an inline modal dialog rather than
navigating away to `/verify-mfa`. This preserves in-progress form entries,
scroll position, and user intent while keeping server-side enforcement unchanged.
The dedicated `/verify-mfa` route remains the entry point for sign-in second
factor challenges, direct route entry guards (such as opening `/change-password`
voluntarily without a recent verification), and fallback navigation.

## Considered Options

- **Always redirect to `/verify-mfa?next=...`**: keeps a single verification
  screen, but forces users to leave the page after filling a form or confirming
  a destructive dialog, discarding unsaved input and requiring them to repeat
  the workflow after returning.
- **Extend the recent verification window beyond 5 minutes**: reduces
  interruptions, but weakens protection against unattended unlocked sessions for
  privileged account operations.
