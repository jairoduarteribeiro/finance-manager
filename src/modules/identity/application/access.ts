import {
  ADMIN_FRESH,
  ADMIN_IDLE,
  SESSION_MAX,
  USER_IDLE,
} from "../domain/policy";

export const identityPaths = {
  signIn: "/",
  access: "/access",
  admin: "/admin",
  verifyMfa: "/verify-mfa",
  recoverAccess: "/recover-access",
  setupMfa: "/setup-mfa",
  changePassword: "/change-password",
  financialWorkspace: "/financial-workspace",
} as const;

export const ALLOWED_MFA_NEXT = new Set<string>([
  identityPaths.admin,
  identityPaths.changePassword,
]);

export function safeMfaNextPath(value: string | null | undefined) {
  if (!value || !ALLOWED_MFA_NEXT.has(value)) return identityPaths.access;
  return value;
}

export function verifyMfaPath(next?: string) {
  if (!next || !ALLOWED_MFA_NEXT.has(next)) return identityPaths.verifyMfa;
  return `${identityPaths.verifyMfa}?next=${encodeURIComponent(next)}`;
}

export type SessionAccess = {
  sessionId: string;
  userId: string;
  credentialVersion: number;
  name: string;
  accessProfile: "admin" | "user";
  createdAt: Date;
  lastActivityAt: Date;
  temporaryPasswordUntil: Date | null;
  twoFactorEnabled: boolean;
  mfaVerifiedAt: Date | null;
  mfaRecoveryUntil: Date | null;
  recoveryCodeCount: number;
};

export function expired(access: SessionAccess, now: Date) {
  const idleLimit = access.accessProfile === "admin" ? ADMIN_IDLE : USER_IDLE;
  return (
    now.getTime() - access.createdAt.getTime() >= SESSION_MAX ||
    now.getTime() - access.lastActivityAt.getTime() >= idleLimit ||
    (access.mfaRecoveryUntil !== null && access.mfaRecoveryUntil <= now)
  );
}

function adminDestination(access: SessionAccess) {
  if (access.mfaRecoveryUntil || !access.twoFactorEnabled)
    return identityPaths.setupMfa;
  if (!access.mfaVerifiedAt) return identityPaths.verifyMfa;
  return access.recoveryCodeCount === 0
    ? identityPaths.setupMfa
    : identityPaths.admin;
}

export function destination(access: SessionAccess, now: Date) {
  if (expired(access, now)) return identityPaths.signIn;
  if (access.temporaryPasswordUntil) {
    return access.temporaryPasswordUntil > now
      ? identityPaths.changePassword
      : identityPaths.signIn;
  }
  if (access.accessProfile === "user") return identityPaths.financialWorkspace;
  return adminDestination(access);
}

export function canIssueRecoveryCodes(access: SessionAccess, now: Date) {
  return (
    !expired(access, now) &&
    access.accessProfile === "admin" &&
    !access.temporaryPasswordUntil &&
    !access.mfaRecoveryUntil &&
    access.twoFactorEnabled &&
    access.mfaVerifiedAt !== null &&
    now.getTime() - access.mfaVerifiedAt.getTime() < ADMIN_FRESH
  );
}

export function freshAdministrator(access: SessionAccess, now: Date) {
  return (
    destination(access, now) === identityPaths.admin &&
    canIssueRecoveryCodes(access, now)
  );
}

function adminPasswordRedirect(access: SessionAccess, now: Date) {
  if (access.mfaRecoveryUntil) return identityPaths.access;
  if (access.temporaryPasswordUntil) {
    return access.twoFactorEnabled && !access.mfaVerifiedAt
      ? identityPaths.verifyMfa
      : null;
  }
  if (!access.twoFactorEnabled || access.recoveryCodeCount === 0)
    return identityPaths.setupMfa;
  return freshAdministrator(access, now)
    ? null
    : verifyMfaPath(identityPaths.changePassword);
}

export function passwordChangeRedirect(access: SessionAccess, now: Date) {
  if (access.temporaryPasswordUntil && access.temporaryPasswordUntil <= now)
    return identityPaths.signIn;
  return access.accessProfile === "admin"
    ? adminPasswordRedirect(access, now)
    : null;
}
