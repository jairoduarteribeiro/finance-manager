import {
  ADMIN_FRESH,
  ADMIN_IDLE,
  SESSION_MAX,
  USER_IDLE,
} from "../domain/policy";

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
  if (expired(access, now)) return "/";
  if (access.temporaryPasswordUntil) {
    return access.temporaryPasswordUntil > now ? "/trocar-senha" : "/";
  }
  if (access.role === "user") return "/financeiro";
  if (!access.twoFactorEnabled) return "/configurar-mfa";
  return access.mfaVerifiedAt ? "/admin" : "/verificar";
}

export function freshAdministrator(access: Access, now: Date) {
  return (
    destination(access, now) === "/admin" &&
    access.mfaVerifiedAt !== null &&
    now.getTime() - access.mfaVerifiedAt.getTime() < ADMIN_FRESH
  );
}
