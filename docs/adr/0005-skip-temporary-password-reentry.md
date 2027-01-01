# Skip temporary password re-entry during mandatory password change

After signing in with a temporary password, the account holder is already
authenticated in a restricted session with a short idle timeout (15 minutes for
administrators, 30 minutes for users) and cannot access any other area until a
personal password is set. Asking them to re-type the 32-character random
temporary password immediately after sign-in adds friction without meaningful
security gain, so mandatory password changes require only the new password and
its confirmation while still verifying on the server that the replacement differs
from the stored temporary password. Voluntary password changes after onboarding
continue to require the current password to protect active sessions against
unattended access.
