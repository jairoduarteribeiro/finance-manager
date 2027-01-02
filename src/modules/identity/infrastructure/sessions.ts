import { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import { database } from "@/shared/infrastructure/database";

import {
  expired,
  type SessionAccess,
  type SignInReason,
} from "../application/access";
import { auth } from "./auth";

export type AccessState =
  | { kind: "active"; access: SessionAccess }
  | { kind: "expired"; reason: SignInReason }
  | { kind: "none" };

type Transaction = Prisma.TransactionClient;
const sessionWithUser = {
  include: {
    user: {
      include: {
        _count: { select: { recoveryCodes: true } },
      },
    },
  },
} satisfies Prisma.SessionDefaultArgs;
type StoredSession = Prisma.SessionGetPayload<typeof sessionWithUser>;

function toAccess(row: StoredSession): SessionAccess | null {
  if (row.credentialVersion !== row.user.credentialVersion) return null;
  return {
    sessionId: row.id,
    userId: row.userId,
    name: row.user.name,
    username: row.user.username,
    accessProfile: row.user.accessProfile,
    credentialVersion: row.credentialVersion,
    mfaVerifiedAt: row.mfaVerifiedAt,
    mfaRecoveryUntil: row.mfaRecoveryUntil,
    recoveryCodeCount: row.user._count.recoveryCodes,
    createdAt: row.createdAt,
    lastActivityAt: row.lastActivityAt,
    temporaryPasswordUntil: row.user.temporaryPasswordUntil,
    twoFactorEnabled: row.user.twoFactorEnabled,
  };
}

function expiryReason(row: StoredSession, now: Date): SignInReason | null {
  if (
    row.user.temporaryPasswordUntil &&
    row.user.temporaryPasswordUntil <= now
  ) {
    return "temporary-password-expired";
  }
  if (
    row.expiresAt <= now ||
    (row.mfaRecoveryUntil && row.mfaRecoveryUntil <= now)
  ) {
    return "session-expired";
  }
  const candidate = toAccess(row);
  if (!candidate) return null;
  return expired(candidate, now) ? "session-expired" : null;
}

async function currentAccess(store: Transaction, id: string) {
  const row = await store.session.findUnique({
    where: { id },
    ...sessionWithUser,
  });
  const now = new Date();
  if (!row || expiryReason(row, now)) return null;
  return toAccess(row);
}

export async function getAccessState(headers: Headers): Promise<AccessState> {
  const session = await auth().getSession({ headers });
  if (!session) return { kind: "none" };
  const row = await database().session.findUnique({
    where: { id: session.session.id },
    ...sessionWithUser,
  });
  if (!row) return { kind: "none" };
  const now = new Date();
  const reason = expiryReason(row, now);
  if (reason) return { kind: "expired", reason };
  const access = toAccess(row);
  if (!access) return { kind: "none" };
  const alive = await database().session.updateMany({
    where: {
      id: access.sessionId,
      credentialVersion: access.credentialVersion,
    },
    data: { lastActivityAt: now },
  });
  return alive.count ? { kind: "active", access } : { kind: "none" };
}

export async function getAccess(headers: Headers) {
  const state = await getAccessState(headers);
  return state.kind === "active" ? state.access : null;
}

export async function lockedAccess(store: Transaction, actor: SessionAccess) {
  await lockAccount(store, actor.userId);
  return currentAccess(store, actor.sessionId);
}

export async function lockAccount(store: Transaction, userId: string) {
  await store.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR NO KEY UPDATE`;
}
