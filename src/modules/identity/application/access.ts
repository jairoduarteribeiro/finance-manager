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

export type Access = {
  sessionId: string;
  userId: string;
  credentialVersion: number;
  name: string;
  role: "admin" | "user";
  createdAt: Date;
  lastActivityAt: Date;
  temporaryPasswordUntil: Date | null;
  twoFactorEnabled: boolean;
  mfaVerifiedAt: Date | null;
};

export function expired(access: Access, now: Date) {
  const idleLimit = access.role === "admin" ? ADMIN_IDLE : USER_IDLE;
  return (
    now.getTime() - access.createdAt.getTime() >= SESSION_MAX ||
    now.getTime() - access.lastActivityAt.getTime() >= idleLimit
  );
}

export function destination(access: Access, now: Date) {
  if (expired(access, now)) return identityPaths.signIn;
  if (access.temporaryPasswordUntil) {
    return access.temporaryPasswordUntil > now
      ? identityPaths.changePassword
      : identityPaths.signIn;
  }
  if (access.role === "user") return identityPaths.financialWorkspace;
  if (!access.twoFactorEnabled) return identityPaths.setupMfa;
  return access.mfaVerifiedAt ? identityPaths.admin : identityPaths.verifyMfa;
}

export function freshAdministrator(access: Access, now: Date) {
  return (
    destination(access, now) === identityPaths.admin &&
    access.mfaVerifiedAt !== null &&
    now.getTime() - access.mfaVerifiedAt.getTime() < ADMIN_FRESH
  );
}
