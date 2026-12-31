import { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import { database } from "@/shared/infrastructure/database";

import { expired, type SessionAccess } from "../application/access";
import { auth } from "./auth";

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

async function currentAccess(store: Transaction, id: string) {
  const row = await store.session.findUnique({
    where: { id },
    ...sessionWithUser,
  });
  const now = new Date();
  if (
    !row ||
    row.expiresAt <= now ||
    (row.mfaRecoveryUntil && row.mfaRecoveryUntil <= now)
  )
    return null;
  const access = toAccess(row);
  return access && !expired(access, now) ? access : null;
}

export async function getAccess(headers: Headers) {
  const session = await auth().getSession({ headers });
  if (!session) return null;
  const access = await currentAccess(database(), session.session.id);
  if (!access) return null;
  const alive = await database().session.updateMany({
    where: {
      id: access.sessionId,
      credentialVersion: access.credentialVersion,
    },
    data: { lastActivityAt: new Date() },
  });
  return alive.count ? access : null;
}

export async function lockedAccess(store: Transaction, actor: SessionAccess) {
  await lockAccount(store, actor.userId);
  return currentAccess(store, actor.sessionId);
}

export async function lockAccount(store: Transaction, userId: string) {
  await store.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR NO KEY UPDATE`;
}
